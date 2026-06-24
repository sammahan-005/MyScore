import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'

/**
 * SessionController handles user authentication and session management.
 * It provides methods for displaying the login page, authenticating users,
 * and logging out.
 */
export default class SessionController {
  /**
   * Display the login page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/login')
  }

  /**
   * Authenticate user credentials and create a new session
   */
  async store({ request, auth, response }: HttpContext) {
    const { matricule, password } = request.all()

    const crypto = await import('node:crypto')
    const env = await import('#start/env')

    const matriculeHash = crypto.default
      .createHmac('sha256', env.default.get('BLIND_INDEX_KEY', 'default_secret'))
      .update(matricule)
      .digest('hex')

    const user = await User.verifyCredentials(matriculeHash, password)

    await auth.use('web').login(user)
    response.redirect().toRoute('dashboard')
  }

  /**
   * Log out the current user and destroy their session
   */
  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.redirect().toRoute('session.create')
  }
}
