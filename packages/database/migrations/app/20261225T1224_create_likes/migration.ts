#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/07512a0796e5737e8488ef8e9ec44f5ae8499063991421dd9419a4383a23d8e9/contract';
import startContract from '../../snapshots/07512a0796e5737e8488ef8e9ec44f5ae8499063991421dd9419a4383a23d8e9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/6de58295608f9f42afa9b2fecd3711af3675b19f0f128debb6d1eeaf40bf5402/contract';
import endContract from '../../snapshots/6de58295608f9f42afa9b2fecd3711af3675b19f0f128debb6d1eeaf40bf5402/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'CommentLike',
        columns: [
          col('commentId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ItemLike',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('placeId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CommentLike',
        constraint: 'CommentLike_userId_commentId_key',
        columns: ['userId', 'commentId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ItemLike',
        constraint: 'ItemLike_userId_placeId_key',
        columns: ['userId', 'placeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommentLike',
        index: 'CommentLike_commentId_idx',
        columns: ['commentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ItemLike',
        index: 'ItemLike_placeId_idx',
        columns: ['placeId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommentLike',
        foreignKey: {
          name: 'CommentLike_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommentLike',
        foreignKey: {
          name: 'CommentLike_commentId_fkey',
          columns: ['commentId'],
          references: { schema: 'public', table: 'Comment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ItemLike',
        foreignKey: {
          name: 'ItemLike_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ItemLike',
        foreignKey: {
          name: 'ItemLike_placeId_fkey',
          columns: ['placeId'],
          references: { schema: 'public', table: 'Place', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
