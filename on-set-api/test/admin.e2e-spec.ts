import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { events, registrations, ticketTiers } from '../src/db/schema.js';

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://onset:onset_dev_password@localhost:5433/onset_test';
const receiptsDir = mkdtempSync(join(tmpdir(), 'onset-receipts-admin-'));
process.env.RECEIPTS_DIR = receiptsDir;
process.env.ADMIN_PASSWORD = 'contraseña-de-prueba-123';
process.env.ADMIN_TOKEN_SECRET = 'x'.repeat(40);

const { AppModule } = await import('../src/app.module.js');

const db = drizzle(process.env.DATABASE_URL, { casing: 'snake_case' });
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('0000000d49484452', 'hex'),
]);

const buyer = (i: number) => ({
  firstName: 'Ana',
  lastName: `Prueba${i}`,
  email: `ana${i}@example.com`,
  phone: '+54 11 5555 0000',
  age: 30,
  city: 'CABA',
  experience: 'Intermedio',
  camera: 'Sony A7 III',
  dietary: 'Vegetariana',
  acceptTerms: true,
  acceptMarketing: true,
  method: 'transfer' as const,
});

describe('panel de transferencias (e2e)', () => {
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
      { eventId: event.id, code: 'presale', label: 'Preventa', price: 250000, seats: 5, position: 1, endsAt: new Date(Date.now() + 86_400_000) },
      { eventId: event.id, code: 'regular', label: 'Regular', price: 350000, seats: 7, position: 2 },
    ]);
  });

  afterAll(async () => {
    await app.close();
    await (db.$client as { end(): Promise<void> }).end();
    rmSync(receiptsDir, { recursive: true, force: true });
  });

  const login = async () => {
    const res = await http.post('/api/admin/login').send({ password: process.env.ADMIN_PASSWORD }).expect(200);
    return `Bearer ${res.body.token as string}`;
  };

  const reserveWithReceipt = async (i: number) => {
    const res = await http.post('/api/registrations').send(buyer(i)).expect(201);
    const id = res.body.registrationId as string;
    await http.post(`/api/registrations/${id}/receipt`).attach('file', PNG, 'c.png').expect(201);
    return id;
  };

  it('rechaza la contraseña incorrecta y los pedidos sin token o con token adulterado', async () => {
    await http.post('/api/admin/login').send({ password: 'otra' }).expect(401);
    await http.get('/api/admin/registrations').expect(401);
    await http.get('/api/admin/registrations').set('Authorization', 'Bearer x.y').expect(401);
    const auth = await login();
    await http.get('/api/admin/registrations').set('Authorization', `${auth}x`).expect(401);
  });

  it('lista las reservas con sus datos y permite filtrar por estado', async () => {
    const id = await reserveWithReceipt(1);
    await http.post('/api/registrations').send(buyer(2)).expect(201);
    const auth = await login();

    const all = await http.get('/api/admin/registrations').set('Authorization', auth).expect(200);
    expect(all.body).toHaveLength(2);
    const pending = await http
      .get('/api/admin/registrations?status=receipt_submitted')
      .set('Authorization', auth)
      .expect(200);
    expect(pending.body).toHaveLength(1);
    expect(pending.body[0]).toMatchObject({ id, hasReceipt: true, dietary: 'Vegetariana', price: 250000 });
    await http.get('/api/admin/registrations?status=nada').set('Authorization', auth).expect(400);
  });

  it('entrega el comprobante solo con sesión y con cabeceras seguras', async () => {
    const id = await reserveWithReceipt(1);
    await http.get(`/api/admin/registrations/${id}/receipt`).expect(401);
    const auth = await login();
    const res = await http.get(`/api/admin/registrations/${id}/receipt`).set('Authorization', auth).expect(200);
    expect(res.headers['content-type']).toContain('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    // Reserva sin comprobante
    const other = await http.post('/api/registrations').send(buyer(2)).expect(201);
    await http
      .get(`/api/admin/registrations/${other.body.registrationId}/receipt`)
      .set('Authorization', auth)
      .expect(404);
  });

  it('confirma una transferencia una sola vez', async () => {
    const id = await reserveWithReceipt(1);
    const auth = await login();
    const ok = await http.post(`/api/admin/registrations/${id}/confirm`).set('Authorization', auth).expect(200);
    expect(ok.body).toEqual({ status: 'paid', overbooked: false });
    const [row] = await db.select().from(registrations).where(eq(registrations.id, id));
    expect(row.status).toBe('paid');
    expect(row.paidAt).not.toBeNull();
    const again = await http.post(`/api/admin/registrations/${id}/confirm`).set('Authorization', auth).expect(409);
    expect(again.body.code).toBe('NOT_PENDING');
  });

  it('cancelar libera el lugar y no se puede cancelar algo ya pagado', async () => {
    const id = await reserveWithReceipt(1);
    const paid = await reserveWithReceipt(2);
    const auth = await login();
    await http.post(`/api/admin/registrations/${paid}/confirm`).set('Authorization', auth).expect(200);
    await http.post(`/api/admin/registrations/${id}/cancel`).set('Authorization', auth).expect(200);
    await http.post(`/api/admin/registrations/${paid}/cancel`).set('Authorization', auth).expect(409);
    const active = await http.get('/api/events/active').expect(200);
    expect(active.body.soldSeats).toBe(1);
    await http
      .post('/api/admin/registrations/00000000-0000-4000-8000-000000000000/confirm')
      .set('Authorization', auth)
      .expect(404);
  });
});
