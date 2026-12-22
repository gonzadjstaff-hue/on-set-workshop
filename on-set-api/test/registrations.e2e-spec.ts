import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { events, registrations, ticketTiers } from '../src/db/schema.js';

// Base de pruebas separada de la de desarrollo. Debe fijarse antes de importar AppModule.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://onset:onset_dev_password@localhost:5433/onset_test';
const receiptsDir = mkdtempSync(join(tmpdir(), 'onset-receipts-'));
process.env.RECEIPTS_DIR = receiptsDir;
process.env.MERCADOPAGO_PAYMENT_URL = 'https://mpago.example/link';

const { AppModule } = await import('../src/app.module.js');

const db = drizzle(process.env.DATABASE_URL, { casing: 'snake_case' });
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('0000000d49484452', 'hex'),
]);

const buyer = (i: number, method: 'mercadopago' | 'transfer' = 'transfer') => ({
  firstName: 'Ana',
  lastName: `Prueba${i}`,
  email: `ana${i}@example.com`,
  phone: '+54 11 5555 0000',
  age: 30,
  city: 'CABA',
  experience: 'Intermedio',
  camera: 'Sony A7 III',
  acceptTerms: true,
  acceptMarketing: false,
  method,
});

describe('reservas (e2e, PostgreSQL real)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    http = request(app.getHttpServer());
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE registrations, leads, ticket_tiers, events CASCADE`);
    const [event] = await db
      .insert(events)
      .values({ slug: 'test', name: 'Test', totalSeats: 12, status: 'open' })
      .returning();
    await db.insert(ticketTiers).values([
      {
        eventId: event.id,
        code: 'presale',
        label: 'Preventa',
        price: 250000,
        seats: 5,
        position: 1,
        endsAt: new Date(Date.now() + 86_400_000),
      },
      { eventId: event.id, code: 'regular', label: 'Regular', price: 350000, seats: 7, position: 2 },
    ]);
  });

  afterAll(async () => {
    await app.close();
    await (db.$client as { end(): Promise<void> }).end();
    rmSync(receiptsDir, { recursive: true, force: true });
  });

  it('informa el tramo vigente y los lugares', async () => {
    const res = await http.get('/api/events/active').expect(200);
    expect(res.body.totalSeats).toBe(12);
    expect(res.body.soldSeats).toBe(0);
    expect(res.body.currentTier).toMatchObject({ code: 'presale', price: 250000, seatsLeftInTier: 5 });
  });

  it('rechaza datos inválidos', async () => {
    await http.post('/api/registrations').send({ ...buyer(1), email: 'no-es-mail' }).expect(400);
    await http.post('/api/registrations').send({ ...buyer(1), acceptTerms: false }).expect(400);
  });

  it('el precio lo decide el servidor aunque el cliente mande otro', async () => {
    const res = await http
      .post('/api/registrations')
      .send({ ...buyer(1, 'mercadopago'), price: 1 })
      .expect(201);
    expect(res.body.amount).toBe(250000);
    expect(res.body.paymentUrl).toBe('https://mpago.example/link');
  });

  it('con 20 reservas simultáneas vende exactamente 12 lugares: 5 a preventa y 7 a regular', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => http.post('/api/registrations').send(buyer(i))),
    );
    const ok = results.filter((r) => r.status === 201);
    const soldOut = results.filter((r) => r.status === 409);

    expect(ok).toHaveLength(12);
    expect(soldOut).toHaveLength(8);
    expect(soldOut.every((r) => r.body.code === 'SOLD_OUT')).toBe(true);
    expect(ok.filter((r) => r.body.amount === 225000)).toHaveLength(5);
    expect(ok.filter((r) => r.body.amount === 315000)).toHaveLength(7);

    const active = await http.get('/api/events/active').expect(200);
    expect(active.body.seatsLeft).toBe(0);
    expect(active.body.currentTier).toBeNull();
  });

  it('el mismo email reutiliza su reserva pendiente y conserva su precio al cambiar de medio de pago', async () => {
    const first = await http.post('/api/registrations').send(buyer(1, 'mercadopago')).expect(201);
    const second = await http.post('/api/registrations').send(buyer(1, 'transfer')).expect(201);
    expect(second.body.registrationId).toBe(first.body.registrationId);
    expect(second.body.method).toBe('transfer');
    expect(second.body.amount).toBe(225000);

    const active = await http.get('/api/events/active').expect(200);
    expect(active.body.soldSeats).toBe(1);
  });

  it('una reserva vencida libera el lugar', async () => {
    const res = await http.post('/api/registrations').send(buyer(1)).expect(201);
    await db
      .update(registrations)
      .set({ holdExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(registrations.id, res.body.registrationId));
    const active = await http.get('/api/events/active').expect(200);
    expect(active.body.soldSeats).toBe(0);
  });

  it('acepta un comprobante real, lo deja pendiente de revisión y bloquea un segundo intento del mismo email', async () => {
    const res = await http.post('/api/registrations').send(buyer(1)).expect(201);
    const id = res.body.registrationId;

    await http
      .post(`/api/registrations/${id}/receipt`)
      .attach('file', Buffer.from('esto no es una imagen'), 'comprobante.png')
      .expect(400);

    const ok = await http
      .post(`/api/registrations/${id}/receipt`)
      .attach('file', PNG, 'comprobante.png')
      .expect(201);
    expect(ok.body.status).toBe('receipt_submitted');

    const again = await http.post('/api/registrations').send(buyer(1)).expect(409);
    expect(again.body.code).toBe('ALREADY_REGISTERED');
  });

  it('no acepta comprobantes en reservas de Mercado Pago ni ids inexistentes', async () => {
    const mp = await http.post('/api/registrations').send(buyer(1, 'mercadopago')).expect(201);
    await http
      .post(`/api/registrations/${mp.body.registrationId}/receipt`)
      .attach('file', PNG, 'c.png')
      .expect(400);
    await http
      .post('/api/registrations/00000000-0000-4000-8000-000000000000/receipt')
      .attach('file', PNG, 'c.png')
      .expect(404);
    await http.post('/api/registrations/no-es-uuid/receipt').attach('file', PNG, 'c.png').expect(400);
  });

  it('guarda el lead una sola vez por email', async () => {
    const lead = { firstName: 'Ana', lastName: 'Lead', email: 'LEAD@Example.com', phone: '1155550000' };
    await http.post('/api/leads').send(lead).expect(204);
    await http.post('/api/leads').send({ ...lead, firstName: 'Anita', acceptMarketing: true }).expect(204);
    const rows = await db.execute(sql`SELECT first_name, accept_marketing, email FROM leads`);
    expect(rows.rows).toHaveLength(1);
    expect(rows.rows[0]).toMatchObject({ first_name: 'Anita', accept_marketing: true, email: 'lead@example.com' });
  });
});
