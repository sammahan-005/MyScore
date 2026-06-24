import type { HttpContext } from '@adonisjs/core/http'
import Note from '#models/note'
// import { dd } from '@adonisjs/core/services/dumper'

export default class DashboardController {
  async index({ view, auth }: HttpContext) {
    const user = auth.user!
    // Fetch notes for the user
    const notes = await Note.query().where('userId', user.id)
    
    return view.render('pages/dashboard', { notes })
  }
}