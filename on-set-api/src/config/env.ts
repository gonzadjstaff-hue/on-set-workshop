import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().default('http://localhost:4200'),
  MERCADOPAGO_PAYMENT_URL: z.string().default(''),
  /** Access Token de Mercado Pago (de prueba `TEST-...` o de producción `APP_USR-...`). Vacío = sin pago automático. */
  MERCADOPAGO_ACCESS_TOKEN: z.string().default(''),
  /** Clave secreta del webhook (panel de Mercado Pago > Webhooks). Sin ella se rechazan todos los avisos. */
  MERCADOPAGO_WEBHOOK_SECRET: z.string().default(''),
  /** URL pública de esta API (para que Mercado Pago avise). Vacía = se usa RENDER_EXTERNAL_URL si existe. */
  API_PUBLIC_URL: z.string().default(''),
  /** Render la completa solo. */
  RENDER_EXTERNAL_URL: z.string().default(''),
  /** Contraseña del panel de reservas. Vacía = panel deshabilitado. */
  ADMIN_PASSWORD: z.string().default(''),
  /** Firma de los tokens del panel (mínimo 32 caracteres). */
  ADMIN_TOKEN_SECRET: z.string().default(''),
  /** Clave de la API de Brevo. Vacía = los mails solo se registran en el log. */
  BREVO_API_KEY: z.string().default(''),
  MAIL_FROM_NAME: z.string().default('ON SET'),
  /** Debe ser un remitente verificado en Brevo. */
  MAIL_FROM_EMAIL: z.string().default(''),
  /** Quién recibe los avisos internos: pagos a revisar y arrepentimientos (vacío = sin aviso). */
  ADMIN_NOTIFY_EMAIL: z.string().default(''),
  MERCADOPAGO_HOLD_MINUTES: z.coerce.number().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  return envSchema.parse(raw);
}
