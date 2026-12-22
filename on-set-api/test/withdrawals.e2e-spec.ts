import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { events, ticketTiers, withdrawals } from '../src/db/schema.js';

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://onset:onset_dev_password@localhost:5433/onset_test';

const { AppModule } = await import('../src/app.module.js');
const db = drizzle(process.env.DATABASE_URL, { casing: 'snake_case' });

describe('botón de arrepentimiento (e2e)', () => {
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
      { eventId: event.id, code: 'regular', label: 'Regular', price: 380000, seats: 12, position: 1 },
    ]);
  });

  afterAll(async () => {
    await app.close();
    await (db.$client as { end(): Promise<void> }).end();
  });

  it('guarda la solicitud y devuelve un código único', async () => {
    const body = { fullName: 'Ana Pérez', email: 'Ana@Example.com', phone: '+54 11 5555 0000' };
    const a = await http.post('/api/withdrawals').send(body).expect(201);
    const b = await http.post('/api/withdrawals').send(body).expect(201);
    expect(a.body.code).toMatch(/^ARR-[A-Z2-9]{8}$/);
    expect(a.body.code).not.toBe(b.body.code);
    const rows = await db.select().from(withdrawals);
    expect(rows).toHaveLength(2);
    expect(rows[0].email).toBe('ana@example.com');
  });

  it('rechaza datos inválidos', async () => {
    await http.post('/api/withdrawals').send({ fullName: '|', email: 'no', phone: 'x' }).expect(400);
  });
});
