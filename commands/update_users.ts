import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class UpdateUsers extends BaseCommand {
  static commandName = 'update:users'
  static description = ''

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const { default: User } = await import('#models/user')
    const users = await User.all()

    for (const user of users) {
      if (!user.matriculeHash) {
        this.logger.info(`Updating user ID: ${user.id}...`)
        // Force trigger the beforeSave hook
        user.matricule = user.matricule
        await user.save()
      }
    }
    this.logger.success('All users updated successfully!')
  }
}