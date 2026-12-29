import { createDatabase } from '@nori/database';
import { config } from '#config';

export const db = createDatabase(config.DATABASE_URL);

export type Db = typeof db;
