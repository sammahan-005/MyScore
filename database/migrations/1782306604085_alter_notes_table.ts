import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'notes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.decimal('cc', 5, 3).nullable()
      table.decimal('ee', 5, 3).nullable()
      table.decimal('proj', 5, 3).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumns('cc', 'ee', 'proj')
    })
  }
}