import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    // Las pruebas nunca deben usar servicios reales aunque exista un .env con claves:
    // sin Brevo (no mandan mails), sin Supabase (guardan en disco) y sin Mercado Pago.
    env: {
      BREVO_API_KEY: '',
      ADMIN_NOTIFY_EMAIL: '',
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      MERCADOPAGO_ACCESS_TOKEN: '',
      MERCADOPAGO_WEBHOOK_SECRET: '',
      MERCADOPAGO_PAYMENT_URL: '',
      API_PUBLIC_URL: '',
      RENDER_EXTERNAL_URL: '',
    },
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
