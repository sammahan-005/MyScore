import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * Subscription middleware checks if the authenticated user has
 * an active subscription before letting them access protected routes.
 */
export default class SubscriptionMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const user = ctx.auth.user

    if (!user) {
      return ctx.response.redirect().toPath('/login')
    }

    const hasActiveSub = await user.hasActiveSubscription()
    if (!hasActiveSub) {
      return ctx.response.redirect().toPath('/payment')
    }

    return next()
  }
}
