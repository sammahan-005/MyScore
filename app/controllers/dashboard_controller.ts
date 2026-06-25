import type { HttpContext } from '@adonisjs/core/http'
import Note from '#models/note'
import Subscription from '#models/subscription'

export default class DashboardController {
  async index({ view, auth }: HttpContext) {
    const user = auth.user!
    // Fetch notes for the user
    const notes = await Note.query().where('userId', user.id)
    
    // Fetch active subscription
    const subscription = await Subscription.query()
      .where('userId', user.id)
      .where('status', 'active')
      .first()
    
    return view.render('pages/dashboard', { notes, subscription })
  }
}