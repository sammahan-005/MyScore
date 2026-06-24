import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import Note from '#models/note'
import env from '#start/env'
import crypto from 'node:crypto'
import logger from '@adonisjs/core/services/logger'
export default class SyncController {
  
  /**
   * Route GET pour que le scraper récupère la liste des matricules à scrapper.
   * Le scraper l'appelle quand il a internet, avant d'aller scraper hors ligne.
   */
  async targets({ request, response }: HttpContext) {
    const apiKey = request.header('X-API-KEY')
    const expectedKey = env.get('SYNC_API_KEY', 'secret_pour_le_scraper_123')
    
    if (!apiKey || apiKey !== expectedKey) {
      return response.unauthorized({ message: 'Clé API manquante ou invalide' })
    }

    // On récupère tous les utilisateurs.
    const users = await User.all()
    const matricules = users.map(u => u.matricule ? u.matricule.trim().toUpperCase() : '').filter(Boolean)

    logger.info(`[Scraper] Demande de cibles reçue. Envoi de ${matricules.length} matricules.`)

    return response.ok({ 
      count: matricules.length,
      targets: matricules 
    })
  }

  /**
   * Route POST pour recevoir les notes du scraper et mettre à jour la BD.
   */
  async store({ request, response }: HttpContext) {
    // 1. Vérification de la clé API
    const apiKey = request.header('X-API-KEY')
    const expectedKey = env.get('SYNC_API_KEY', 'secret_pour_le_scraper_123')
    
    if (!apiKey || apiKey !== expectedKey) {
      return response.unauthorized({ message: 'Clé API manquante ou invalide' })
    }

    // 2. Récupération des données
    const data = request.input('data', [])
    
    logger.info(`[Scraper] Réception de données de synchronisation pour ${data.length} étudiants. Début du traitement...`)

    let createdNotesCount = 0
    let updatedNotesCount = 0
    let ignoredStudentsCount = 0

    // 3. Traitement
    for (const studentData of data) {
      const { matricule, notes } = studentData

      if (!matricule) continue

      const normalizedMatricule = matricule.trim().toUpperCase()

      // Calculer le hash pour trouver l'utilisateur sans déchiffrer toute la BD
      const matriculeHash = crypto
        .createHmac('sha256', env.get('BLIND_INDEX_KEY', 'default_secret'))
        .update(normalizedMatricule)
        .digest('hex')

      // Chercher l'utilisateur (on s'assure qu'il est inscrit)
      let user = await User.findBy('matriculeHash', matriculeHash)
      
      if (!user) {
        // L'utilisateur n'est pas inscrit.
        // COMME DEMANDÉ : On ne le crée pas, on ignore purement et simplement ses données.
        ignoredStudentsCount++
        continue
      }

      // 4. Insérer ou mettre à jour les notes de cet utilisateur existant
      for (const noteData of (notes || [])) {
        const existingNote = await Note.query()
          .where('userId', user.id)
          .where('codeUe', noteData.codeUe)
          .where('semestre', noteData.semestre)
          .where('anneeAcademique', noteData.anneeAcademique)
          .first()

        if (existingNote) {
          // Mise à jour de la note existante
          existingNote.merge({
            nomUe: noteData.nomUe,
            note: noteData.note,
            semestre: noteData.semestre,
            anneeAcademique: noteData.anneeAcademique,
            cc: noteData.cc,
            ee: noteData.ee,
            proj: noteData.proj
          })
          await existingNote.save()
          updatedNotesCount++
        } else {
          // Création d'une nouvelle note liée à cet utilisateur
          await Note.create({
            userId: user.id,
            codeUe: noteData.codeUe,
            nomUe: noteData.nomUe,
            note: noteData.note,
            semestre: noteData.semestre,
            anneeAcademique: noteData.anneeAcademique,
            cc: noteData.cc,
            ee: noteData.ee,
            proj: noteData.proj
          })
          createdNotesCount++
        }
      }
    }

    logger.info(`[Scraper] Synchronisation terminée avec succès. Notes créées: ${createdNotesCount}, Mises à jour: ${updatedNotesCount}, Étudiants non-inscrits ignorés: ${ignoredStudentsCount}`)

    return response.ok({
      message: 'Synchronisation réussie',
      details: {
        students_processed: data.length,
        ignored_unregistered_students: ignoredStudentsCount,
        notes_created: createdNotesCount,
        notes_updated: updatedNotesCount
      }
    })
  }
}
