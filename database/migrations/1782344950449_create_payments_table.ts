import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'payments'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().references('id').inTable('users').onDelete('cascade').onUpdate('cascade')
      table.integer('subscription_id').unsigned().references('id').inTable('subscriptions').onDelete('set null').onUpdate('cascade').nullable()
      table.integer('amount').notNullable()
      table.string('currency').notNullable().defaultTo('XOF')
      table.string('status').notNullable().defaultTo('pending')
      table.string('payment_method').nullable()
      table.string('transaction_reference').nullable().unique()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}