import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().default('http://localhost:4200'),
  MERCADOPAGO_PAYMENT_URL: z.string().default(''),
  RECEIPTS_DIR: z.string().default('storage/receipts'),
  /** Contraseña del panel de transferencias. Vacía = panel deshabilitado. */
  ADMIN_PASSWORD: z.string().default(''),
  /** Firma de los tokens del panel (mínimo 32 caracteres). */
  ADMIN_TOKEN_SECRET: z.string().default(''),
  /** Clave de la API de Brevo. Vacía = los mails solo se registran en el log. */
  BREVO_API_KEY: z.string().default(''),
  MAIL_FROM_NAME: z.string().default('ON SET'),
  /** Debe ser un remitente verificado en Brevo. */
  MAIL_FROM_EMAIL: z.string().default(''),
  /** Quién recibe el aviso de cada comprobante nuevo (vacío = sin aviso). */
  ADMIN_NOTIFY_EMAIL: z.string().default(''),
  TRANSFER_HOLD_HOURS: z.coerce.number().positive().default(48),
  MERCADOPAGO_HOLD_MINUTES: z.coerce.number().positive().default(60),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  return envSchema.parse(raw);
}
