import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** Base inyectable con `@InjectDrizzle()`. */
export type Database = NodePgDatabase;

/** Lo mínimo que necesitan las consultas de lectura: sirve tanto para la base como para una transacción. */
export type Reader = Pick<Database, 'select'>;
