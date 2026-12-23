# ON SET · API

Backend del workshop (NestJS 12 + PostgreSQL + Drizzle). Cada edición del workshop es un registro (`events`) con sus tramos de precio (`ticket_tiers`), así que reutilizar la página es crear otra edición.

## Puesta en marcha

```bash
docker compose up -d          # PostgreSQL en el puerto 5433
cp .env.example .env          # solo la primera vez
npm install
npm run db:migrate            # crea las tablas
npm run db:seed               # crea la edición de marzo 2027 (idempotente)
npm run start:dev             # http://localhost:3000/api
```

## Endpoints (prefijo `/api`)

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/events/active` | Edición abierta, tramos, lugares vendidos y tramo vigente |
| POST | `/leads` | Guarda un contacto (una fila por email y edición) |
| POST | `/registrations` | Reserva un lugar. El precio lo decide el servidor |

## Reglas de negocio

- Las reservas de una edición se serializan con un bloqueo de fila dentro de una transacción: nunca se vende más del cupo.
- Una reserva pendiente retiene el lugar (`MERCADOPAGO_HOLD_MINUTES`); vencida, lo libera.
- El único medio de pago es Mercado Pago. Un pago confirmado retiene el lugar.
- Un mismo email reutiliza su reserva pendiente (conserva tramo y precio); si ya pagó, responde `409 ALREADY_REGISTERED`.

## Pruebas

```bash
npm test          # unitarias (lógica de tramos)
npm run test:e2e  # contra PostgreSQL real, base `onset_test` (incluye 20 reservas simultáneas)
```

La base de pruebas se crea una vez:

```bash
docker exec onset-db psql -U onset -d postgres -c "CREATE DATABASE onset_test"
DATABASE_URL=postgres://onset:onset_dev_password@localhost:5433/onset_test npx drizzle-kit migrate
```

## Pendiente

Espejo en Google Sheets y login con Google.
