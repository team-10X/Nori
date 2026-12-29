#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3a57703fa107f9910579d5c6c05ce815cee88e425dfc85f6270d40e1b39848eb/contract';
import endContract from '../../snapshots/3a57703fa107f9910579d5c6c05ce815cee88e425dfc85f6270d40e1b39848eb/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Place',
        columns: [
          col('addressKo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('category1', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('category2', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('category3', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('descriptionKo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detailModifiedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('homepageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('imageCopyright', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('isHidden', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('latitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('longitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('nameKo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('regionCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sigunguCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceModifiedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('startDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('translationFailures', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('visitInfoKo', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Place_type_check_fe402629',
            sql`"type" IN ('FESTIVAL', 'ATTRACTION', 'CULTURE', 'LEISURE', 'ACCOMMODATION', 'SHOPPING', 'RESTAURANT', 'TRAVEL_COURSE')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'PlaceImage',
        columns: [
          col('copyright', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('placeId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sortOrder', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'PlaceTranslation',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('language', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('placeId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sourceHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('visitInfo', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SyncRun',
        columns: [
          col('errorMessage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('failedCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('finishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('savedCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('startedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('syncedDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('translatedCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('SyncRun_kind_check_dcee41e6', sql`"kind" IN ('INITIAL', 'DAILY')`),
          checkExpression(
            'SyncRun_status_check_a023d6b4',
            sql`"status" IN ('RUNNING', 'SUCCEEDED', 'FAILED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('password', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PlaceImage',
        constraint: 'PlaceImage_placeId_sortOrder_key',
        columns: ['placeId', 'sortOrder'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PlaceTranslation',
        constraint: 'PlaceTranslation_placeId_language_key',
        columns: ['placeId', 'language'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Place',
        index: 'Place_latitude_longitude_idx_cf6c2b2c',
        columns: ['latitude', 'longitude'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Place',
        index: 'Place_type_endDate_idx_5c68bba9',
        columns: ['type', 'endDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Place',
        index: 'Place_type_sourceModifiedAt_idx_5c1d4fbc',
        columns: ['type', 'sourceModifiedAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PlaceImage',
        foreignKey: {
          name: 'PlaceImage_placeId_fkey',
          columns: ['placeId'],
          references: { schema: 'public', table: 'Place', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PlaceTranslation',
        foreignKey: {
          name: 'PlaceTranslation_placeId_fkey',
          columns: ['placeId'],
          references: { schema: 'public', table: 'Place', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
