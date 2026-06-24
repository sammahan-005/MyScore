import vine from '@vinejs/vine'

/**
 * Shared rules for matricule and password.
 */
const matricule = () => vine.string().maxLength(50)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  matricule: matricule().unique({ table: 'users', column: 'matricule' }),
  password: password().confirmed({
    confirmationField: 'passwordConfirmation',
  }),
})
