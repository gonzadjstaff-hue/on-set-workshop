import { createHmac } from 'node:crypto';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { events, registrations, ticketTiers } from '../src/db/schema.js';

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://onset:onset_dev_password@localhost:5433/onset_test';
process.env.MERCADOPAGO_ACCESS_TOKEN = 'TEST-token-de-prueba';
process.env.MERCADOPAGO_WEBHOOK_SECRET = 'secreto-de-prueba';
process.env.API_PUBLIC_URL = 'https://api.example.com';
process.env.CORS_ORIGINS = 'https://front.example.com';

const { AppModule } = await import('../src/app.module.js');
const { MercadoPagoService } = await import('../src/mercadopago/mercadopago.service.js');
const db = drizzle(process.env.DATABASE_URL, { casing: 'snake_case' });

const buyer = (i: number) => ({
  firstName: 'Ana',
  lastName: `Prueba${i}`,
  email: `mp${i}@example.com`,
  phone: '+54 11 5555 0000',
  age: 30,
  city: 'CABA',
  experience: 'Intermedio',
  camera: 'Sony A7 III',
  acceptTerms: true,
  acceptMarketing: false,
  method: 'mercadopago' as const,
});

/** Firma igual que Mercado Pago para un aviso de pago. */
function signed(paymentId: string) {
  const requestId = `req-${paymentId}`;
  const ts = '1700000000';
  const v1 = createHmac('sha256', process.env.MERCADOPAGO_WEBHOOK_SECRET!)
    .update(`id:${paymentId};request-id:${requestId};ts:${ts};`)
    .digest('hex');
  return { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId };
}

describe('Mercado Pago (e2e, Mercado Pago simulado)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let preferenceBody: Record<string, unknown> | undefined;
  let payments: Record<string, unknown>;
  let preferenceStatus = 201;

  beforeAll(async () => {
    const realFetch = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url === 'https://api.mercadopago.com/checkout/preferences') {
        preferenceBody = JSON.parse(String(init?.body));
        return preferenceStatus === 201
          ? Response.json({ init_point: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=abc' }, { status: 201 })
          : new Response('boom', { status: 500 });
      }
      const search = url.match(/\/v1\/payments\/search\?external_reference=(.+)$/);
      if (search) {
        return Response.json({ results: Object.values(payments).filter((p) => (p as { external_reference: string }).external_reference === search[1]) });
      }
      const m = url.match(/^https:\/\/api\.mercadopago\.com\/v1\/payments\/(.+)$/);
      if (m) {
        const p = payments[m[1]];
        return p ? Response.json(p) : new Response('not found', { status: 404 });
      }
      return realFetch(input, init);
    });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    http = request(app.getHttpServer());
  });

  beforeEach(async () => {
    preferenceBody = undefined;
    payments = {};
    preferenceStatus = 201;
    await db.execute(sql`TRUNCATE registrations, leads, ticket_tiers, events CASCADE`);
    const [event] = await db
      .insert(events)
      .values({ slug: 'test', name: 'Test', totalSeats: 12, status: 'open' })
      .returning();
    await db.insert(ticketTiers).values([
      { eventId: event.id, code: 'regular', label: 'Regular', price: 350000, seats: 12, position: 1 },
    ]);
  });

  afterAll(async () => {
    await app.close();
    await (db.$client as { end(): Promise<void> }).end();
    vi.unstubAllGlobals();
  });

  async function reserve(i = 1) {
    const res = await http.post('/api/registrations').send(buyer(i)).expect(201);
    return res.body as { registrationId: string; amount: number; paymentUrl: string };
  }

  const statusOf = async (id: string) =>
    (await db.select().from(registrations).where(eq(registrations.id, id)))[0];

  it('crea el pago en Mercado Pago con el precio del servidor y devuelve su dirección', async () => {
    const r = await reserve();
    expect(r.paymentUrl).toBe('https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=abc');
    expect(r.amount).toBe(350000);
    expect(preferenceBody).toMatchObject({
      external_reference: r.registrationId,
      items: [{ unit_price: 350000, currency_id: 'ARS', quantity: 1 }],
      notification_url: 'https://api.example.com/api/webhooks/mercadopago',
      auto_return: 'approved',
      back_urls: { success: 'https://front.example.com/pago?estado=ok' },
      payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] },
    });
  });

  it('si Mercado Pago falla al crear el pago, responde 502', async () => {
    preferenceStatus = 500;
    await http.post('/api/registrations').send(buyer(1)).expect(502);
  });

  it('rechaza avisos con firma inválida y no toca la reserva', async () => {
    const r = await reserve();
    payments['111'] = { id: 111, status: 'approved', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };
    await http.post('/api/webhooks/mercadopago?data.id=111&type=payment').set('x-signature', 'ts=1,v1=00').set('x-request-id', 'x').expect(401);
    await http.post('/api/webhooks/mercadopago?data.id=111&type=payment').expect(401);
    expect((await statusOf(r.registrationId)).status).toBe('pending_payment');
  });

  it('un pago aprobado confirma la reserva, y repetir el aviso no hace nada más', async () => {
    const r = await reserve();
    payments['222'] = { id: 222, status: 'approved', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };

    const first = await http.post('/api/webhooks/mercadopago?data.id=222&type=payment').set(signed('222')).expect(200);
    expect(first.body.outcome).toBe('confirmed');
    const row = await statusOf(r.registrationId);
    expect(row.status).toBe('paid');
    expect(row.mpPaymentId).toBe('222');
    expect(row.paidAt).not.toBeNull();

    const again = await http.post('/api/webhooks/mercadopago?data.id=222&type=payment').set(signed('222')).expect(200);
    expect(again.body.outcome).toBe('already-confirmed');
  });

  it('no confirma si el monto pagado no coincide', async () => {
    const r = await reserve();
    payments['333'] = { id: 333, status: 'approved', external_reference: r.registrationId, transaction_amount: 1000, currency_id: 'ARS' };
    const res = await http.post('/api/webhooks/mercadopago?data.id=333&type=payment').set(signed('333')).expect(200);
    expect(res.body.outcome).toBe('needs-attention');
    expect((await statusOf(r.registrationId)).status).toBe('pending_payment');
  });

  it('no confirma pagos pendientes o rechazados', async () => {
    const r = await reserve();
    payments['444'] = { id: 444, status: 'pending', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };
    const res = await http.post('/api/webhooks/mercadopago?data.id=444&type=payment').set(signed('444')).expect(200);
    expect(res.body.outcome).toBe('not-approved');
    expect((await statusOf(r.registrationId)).status).toBe('pending_payment');
  });

  it('un pago sobre una reserva cancelada pide atención y no la reactiva', async () => {
    const r = await reserve();
    await db.update(registrations).set({ status: 'cancelled' }).where(eq(registrations.id, r.registrationId));
    payments['555'] = { id: 555, status: 'approved', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };
    const res = await http.post('/api/webhooks/mercadopago?data.id=555&type=payment').set(signed('555')).expect(200);
    expect(res.body.outcome).toBe('needs-attention');
    expect((await statusOf(r.registrationId)).status).toBe('cancelled');
  });

  it('confirma un pago aprobado aunque el aviso nunca haya llegado', async () => {
    const r = await reserve();
    const pending = await reserve(2);
    payments['888'] = { id: 888, status: 'approved', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };

    await app.get(MercadoPagoService).reconcile();

    expect((await statusOf(r.registrationId)).status).toBe('paid');
    expect((await statusOf(r.registrationId)).mpPaymentId).toBe('888');
    expect((await statusOf(pending.registrationId)).status).toBe('pending_payment');
  });

  it('ignora avisos de otros tipos y pagos de otras referencias', async () => {
    const other = await http.post('/api/webhooks/mercadopago?data.id=666&type=merchant_order').set(signed('666')).expect(200);
    expect(other.body.outcome).toBeUndefined();
    payments['777'] = { id: 777, status: 'approved', external_reference: 'no-es-nuestra', transaction_amount: 1, currency_id: 'ARS' };
    const res = await http.post('/api/webhooks/mercadopago?data.id=777&type=payment').set(signed('777')).expect(200);
    expect(res.body.outcome).toBe('unknown-registration');
  });

  describe('retomar el pago', () => {
    const resume = (id: string) => http.post(`/api/registrations/${id}/resume`);
    const expire = (id: string) =>
      db.update(registrations).set({ holdExpiresAt: new Date(Date.now() - 60_000) }).where(eq(registrations.id, id));

    it('vuelve a reservar el lugar y crea un pago nuevo para la misma reserva', async () => {
      const r = await reserve();
      await expire(r.registrationId);
      preferenceBody = undefined;
      const res = await resume(r.registrationId).expect(200);
      expect(res.body).toEqual({ amount: 350000, priceChanged: false, paymentUrl: r.paymentUrl });
      expect(preferenceBody).toMatchObject({ external_reference: r.registrationId, items: [{ unit_price: 350000 }] });
      const row = await statusOf(r.registrationId);
      expect(row.holdExpiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(await db.select().from(registrations)).toHaveLength(1);

      payments['901'] = { id: 901, status: 'approved', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };
      await http.post('/api/webhooks/mercadopago?data.id=901&type=payment').set(signed('901')).expect(200);
      expect((await statusOf(r.registrationId)).status).toBe('paid');
    });

    it('si el lugar venció, cobra el precio vigente y lo avisa', async () => {
      const r = await reserve();
      await db.update(ticketTiers).set({ price: 400000 });
      await expire(r.registrationId);
      const res = await resume(r.registrationId).expect(200);
      expect(res.body).toMatchObject({ amount: 400000, priceChanged: true });
      expect(preferenceBody).toMatchObject({ items: [{ unit_price: 400000 }] });
      expect((await statusOf(r.registrationId)).price).toBe(400000);
    });

    it('no permite pagar dos veces ni retomar reservas pagadas, canceladas o inexistentes', async () => {
      const r = await reserve();
      payments['902'] = { id: 902, status: 'in_process', external_reference: r.registrationId, transaction_amount: 350000, currency_id: 'ARS' };
      expect((await resume(r.registrationId).expect(409)).body.code).toBe('PAYMENT_IN_PROGRESS');
      payments = {};
      await db.update(registrations).set({ status: 'paid' });
      expect((await resume(r.registrationId).expect(409)).body.code).toBe('ALREADY_REGISTERED');
      await db.update(registrations).set({ status: 'cancelled' });
      expect((await resume(r.registrationId).expect(404)).body.code).toBe('RESERVATION_CLOSED');
      await resume('00000000-0000-4000-8000-000000000000').expect(404);
      await resume('no-es-un-id').expect(400);
    });

    it('no retoma si se agotaron los lugares', async () => {
      const r = await reserve();
      await expire(r.registrationId);
      await db.update(events).set({ totalSeats: 1 });
      await reserve(2);
      expect((await resume(r.registrationId).expect(409)).body.code).toBe('SOLD_OUT');
    });
  });
});
