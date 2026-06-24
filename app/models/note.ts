import { NoteSchema } from '#database/schema'
import { column } from '@adonisjs/lucid/orm'

export default class Note extends NoteSchema {
  @column({ columnName: 'code_UE' })
  declare codeUe: string | null

  @column({ columnName: 'nom_UE' })
  declare nomUe: string | null
}