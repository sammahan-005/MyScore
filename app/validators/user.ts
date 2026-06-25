import vine from '@vinejs/vine'
import db from '@adonisjs/lucid/services/db'
import crypto from 'node:crypto'
import env from '#start/env'

/**
 * Custom rule to check if the hashed matricule is unique in the database.
 * Since the matricule is encrypted, we compare its hash (blind index)
 * against the unique matricule_hash column.
 */
const uniqueMatriculeRule = vine.createRule(async (value, _, field) => {
  if (typeof value !== 'string') {
    return
  }

  const hash = crypto
    .createHmac('sha256', env.get('BLIND_INDEX_KEY', 'default_secret'))
    .update(value.trim().toUpperCase())
    .digest('hex')

  const user = await db
    .from('users')
    .where('matricule_hash', hash)
    .first()

  if (user) {
    field.report(
      'Ce matricule est déjà utilisé.',
      'uniqueMatricule',
      field
    )
  }
})

/**
 * Shared rules for matricule and password.
 */
const matricule = () => vine.string().maxLength(50)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  matricule: matricule().use(uniqueMatriculeRule()),
  password: password().confirmed({
    confirmationField: 'passwordConfirmation',
  }),
})
