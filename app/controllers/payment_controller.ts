import type { HttpContext } from '@adonisjs/core/http'
import env from '#start/env'
import Payment from '#models/payment'
import Subscription from '#models/subscription'
import { DateTime } from 'luxon'

export default class PaymentController {
  /**
   * Show the payment form.
   */
  async show({ view, auth, response }: HttpContext) {
    const user = auth.user!
    const hasActiveSub = await user.hasActiveSubscription()
    
    if (hasActiveSub) {
      return response.redirect().toRoute('dashboard')
    }

    return view.render('pages/payment', {
      amount: 100,
    })
  }

  /**
   * Initiate payment charge via NegPay API.
   */
  async charge({ request, response, auth, session }: HttpContext) {
    const user = auth.user!
    const phone = request.input('customer_phone')

    // Simple validation
    if (!phone) {
      session.flash('errors', { message: 'Veuillez renseigner un numéro de téléphone.' })
      return response.redirect().back()
    }

    // Clean phone number (remove spaces, enforce country code or format if needed)
    let cleanedPhone = phone.replace(/[\s\-\+]/g, '')
    if (cleanedPhone.startsWith('00237')) {
      cleanedPhone = cleanedPhone.slice(5)
    } else if (cleanedPhone.startsWith('+237')) {
      cleanedPhone = cleanedPhone.slice(4)
    }

    // NegPay Cameroon format is typically 2376XXXXXXXX. If length is 9, prepend 237.
    if (cleanedPhone.length === 9 && cleanedPhone.startsWith('6')) {
      cleanedPhone = `237${cleanedPhone}`
    }

    const localPhone = cleanedPhone.startsWith('237') ? cleanedPhone.slice(3) : cleanedPhone

    // Verify Cameroonian mobile number format
    if (!/^6[0-9]{8}$/.test(localPhone)) {
      session.flash('errors', { message: 'Le numéro de téléphone saisi est incorrect. Il doit contenir 9 chiffres et commencer par un 6.' })
      return response.redirect().back()
    }

    // Detect operator based on prefix regex
    let detectedOperator: 'MTN' | 'ORANGE' | null = null

    if (/^(69[0-9]{7}|65[5-9][0-9]{6}|64[0-3][0-9]{6})$/.test(localPhone)) {
      detectedOperator = 'ORANGE'
    } else if (/^(67[0-9]{7}|68[0-3][0-9]{6}|65[0-4][0-9]{6})$/.test(localPhone)) {
      detectedOperator = 'MTN'
    }

    if (!detectedOperator) {
      session.flash('errors', { message: "Opérateur non pris en charge. Veuillez utiliser un numéro MTN MoMo ou Orange Money valide." })
      return response.redirect().back()
    }

    // Re-ensure country code is prepended
    if (cleanedPhone.length === 9) {
      cleanedPhone = `237${cleanedPhone}`
    }

    const uniqueReference = `CMD-${user.id}-${Date.now()}`

    try {
      const apiKey = env.get('NEGPAY_SECRET_KEY')
      
      const negpayResponse = await fetch('https://api.negpay.negou.tech/api/v1/payments/charge/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          amount: 100, // 100 FCFA
          customer_phone: cleanedPhone,
          operator: detectedOperator,
          reference: uniqueReference,
        }),
      })

      if (!negpayResponse.ok) {
        const errorText = await negpayResponse.text()
        console.error('[NegPay Charge Error]', errorText)
        session.flash('errors', { message: 'La tentative de paiement a échoué. Veuillez réessayer.' })
        return response.redirect().back()
      }

      const responseData = (await negpayResponse.json()) as {
        transaction_id: string
        status: string
        pay_token?: string
        message?: string
      }

      // Create a pending payment in our DB
      await Payment.create({
        userId: user.id,
        amount: 100,
        currency: 'XAF', // Or XAF depending on local gateway config
        status: 'pending',
        paymentMethod: detectedOperator,
        transactionReference: responseData.transaction_id,
      })

      // Store in session to display on pending page
      session.put('pending_transaction_id', responseData.transaction_id)

      return response.redirect().toPath('/payment/pending')
    } catch (error) {
      console.error('[NegPay Charge Exception]', error)
      session.flash('errors', { message: 'Une erreur de connexion est survenue. Veuillez réessayer.' })
      return response.redirect().back()
    }
  }

  /**
   * Show the pending payment / USSD push validation page.
   */
  async pending({ view, session, response }: HttpContext) {
    const transactionId = session.get('pending_transaction_id')
    if (!transactionId) {
      return response.redirect().toPath('/payment')
    }

    const payment = await Payment.findBy('transactionReference', transactionId)
    if (!payment) {
      return response.redirect().toPath('/payment')
    }

    return view.render('pages/payment_pending', {
      payment,
      transactionId,
    })
  }

  /**
   * Endpoint for AJAX polling to check payment status.
   */
  async checkStatus({ params, response }: HttpContext) {
    const transactionId = params.id
    const payment = await Payment.findBy('transactionReference', transactionId)
    
    if (!payment) {
      return response.notFound({ message: 'Paiement non trouvé' })
    }

    // If it's already marked completed in our database, return SUCCESSFUL immediately
    if (payment.status === 'completed') {
      return response.ok({ status: 'SUCCESSFUL' })
    }

    try {
      const apiKey = env.get('NEGPAY_SECRET_KEY')
      
      const negpayResponse = await fetch(`https://api.negpay.negou.tech/api/v1/payments/status/${transactionId}/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      })

      if (!negpayResponse.ok) {
        return response.ok({ status: 'PENDING' }) // Keep polling if api returns error temporarily
      }

      const responseData = (await negpayResponse.json()) as {
        status: string
        amount?: number
        reference?: string
      }

      const status = responseData.status.toUpperCase()

      if (status === 'SUCCESSFUL' || status === 'SUCCESS') {
        const now = DateTime.now()
        
        // Find existing subscription (active or expired)
        let sub = await Subscription.query()
          .where('userId', payment.userId!)
          .first()

        if (sub) {
          sub.status = 'active'
          sub.startDate = now
          sub.endDate = now.plus({ days: 30 })
          await sub.save()
        } else {
          sub = await Subscription.create({
            userId: payment.userId!,
            status: 'active',
            startDate: now,
            endDate: now.plus({ days: 30 }),
          })
        }

        // Update payment status and link to subscription
        payment.status = 'completed'
        payment.subscriptionId = sub.id
        await payment.save()

        return response.ok({ status: 'SUCCESSFUL' })
      } else if (status === 'FAILED' || status === 'FAIL' || status === 'REJECTED') {
        payment.status = 'failed'
        await payment.save()
        return response.ok({ status: 'FAILED' })
      }

      return response.ok({ status: 'PENDING' })
    } catch (error) {
      console.error('[NegPay Check Status Exception]', error)
      return response.ok({ status: 'PENDING' }) // fallback to pending on error
    }
  }
}
