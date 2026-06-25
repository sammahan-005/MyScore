import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import encryption from '@adonisjs/core/services/encryption'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { column, beforeSave } from '@adonisjs/lucid/orm'
import crypto from 'node:crypto'
import env from '#start/env'
import Subscription from '#models/subscription'

/**
 * User model represents a user in the application.
 * It extends UserSchema and includes authentication capabilities
 * through the withAuthFinder mixin.
 */
export default class User extends compose(UserSchema, withAuthFinder(hash, { uids: ['matriculeHash'] })) {
  @column({
    prepare: (value: string) => encryption.encrypt(value.trim().toUpperCase()),
    consume: (value: string | null) => value ? encryption.decrypt(value) : value,
  })
  declare matricule: string

  @beforeSave()
  static async setMatriculeHash(user: User) {
    if (user.$dirty.matricule) {
      user.matriculeHash = crypto
        .createHmac('sha256', env.get('BLIND_INDEX_KEY', 'default_secret'))
        .update(user.matricule.trim().toUpperCase())
        .digest('hex')
    }
  }

  /**
   * Get the user's initials from their matricule.
   * Returns the first two characters of the matricule.
   */
  get initials() {
    return this.matricule ? this.matricule.slice(0, 2).toUpperCase() : 'US'
  }

  /**
   * Checks if the user has an active subscription.
   */
  async hasActiveSubscription(): Promise<boolean> {
    const activeSub = await Subscription.query()
      .where('userId', this.id)
      .first()

    if (!activeSub) {
      return false
    }

    return activeSub.hasActiveSubscription()
  }
}
