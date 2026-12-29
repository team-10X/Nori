#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/07512a0796e5737e8488ef8e9ec44f5ae8499063991421dd9419a4383a23d8e9/contract';
import endContract from '../../snapshots/07512a0796e5737e8488ef8e9ec44f5ae8499063991421dd9419a4383a23d8e9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e7022779d2ea0d475f512f5dbfd8b0122e7fc782840e22e54e5ef2e606c4647b/contract';
import startContract from '../../snapshots/e7022779d2ea0d475f512f5dbfd8b0122e7fc782840e22e54e5ef2e606c4647b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Comment',
        columns: [
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('editedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('placeId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('rating', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('Comment_rating_range_5123b83d', sql`rating BETWEEN 1 AND 5`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Comment',
        constraint: 'Comment_userId_placeId_key',
        columns: ['userId', 'placeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_placeId_createdAt_idx',
        columns: ['placeId', 'createdAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_placeId_fkey',
          columns: ['placeId'],
          references: { schema: 'public', table: 'Place', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
