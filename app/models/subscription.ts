import { SubscriptionSchema } from '#database/schema'
import { DateTime } from 'luxon'

export default class Subscription extends SubscriptionSchema {
  
  /**
   * Check if this subscription is currently active
   */
  async hasActiveSubscription(now: DateTime = DateTime.now().setZone('UTC')): Promise<boolean> {
    const sub = (this.status === 'active' && !!this.endDate && this.endDate > now)

    if (!sub && this.status !== 'inactive') {
      this.status = 'inactive'
      await this.save()
    }
    
    return sub
  }
}