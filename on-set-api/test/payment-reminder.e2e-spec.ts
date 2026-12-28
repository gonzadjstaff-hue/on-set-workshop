import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import { events, registrations, ticketTiers } from '../src/db/schema.js';
import type { MailMessage } from '../src/mail/mail.templates.js';

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://onset:onset_dev_password@localhost:5433/onset_test';
process.env.MERCADOPAGO_ACCESS_TOKEN = 'TEST-token-de-prueba';

const { AppModule } = await import('../src/app.module.js');
const { MailService } = await import('../src/mail/mail.service.js');
const { PaymentReminderService } = await import('../src/registrations/payment-reminder.service.js');
const db = drizzle(process.env.DATABASE_URL, { casing: 'snake_case' });

const HOUR = 3_600_000;

describe('ayuda con el pago incompleto (e2e, Mercado Pago simulado)', () => {
  let app: INestApplication;
  let ids: { eventId: string; tierId: string };
  let paymentStatus: string | null;
  let mpDown: boolean;
  let mailOk: boolean;
  let sent: MailMessage[];

  beforeAll(async () => {
    vi.stubGlobal('fetch', async (input: string) => {
      if (!input.startsWith('https://api.mercadopago.com/v1/payments/search')) throw new Error(`Pedido inesperado: ${input}`);
      if (mpDown) return new Response('boom', { status: 500 });
      return Response.json({ results: paymentStatus ? [{ id: 1, status: paymentStatus }] : [] });
    });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    vi.spyOn(app.get(MailService), 'send').mockImplementation(async (m) => {
      if (mailOk) sent.push(m);
      return mailOk;
    });
  });

  beforeEach(async () => {
    paymentStatus = null;
    mpDown = false;
    mailOk = true;
    sent = [];
    await db.execute(sql`TRUNCATE registrations, leads, ticket_tiers, events CASCADE`);
    const [event] = await db.insert(events).values({ slug: 'test', name: 'Test', totalSeats: 1, status: 'open' }).returning();
    const [tier] = await db
      .insert(ticketTiers)
      .values({ eventId: event.id, code: 'regular', label: 'Regular', price: 350000, seats: 1, position: 1 })
      .returning();
    ids = { eventId: event.id, tierId: tier.id };
  });

  afterAll(async () => {
    await app.close();
    await (db.$client as { end(): Promise<void> }).end();
    vi.unstubAllGlobals();
  });

  const add = async (hoursAgo: number, extra: Partial<typeof registrations.$inferInsert> = {}) => {
    const createdAt = new Date(Date.now() - hoursAgo * HOUR);
    const [row] = await db
      .insert(registrations)
      .values({
        ...ids,
        method: 'mercadopago',
        price: 350000,
        firstName: 'Ana',
        lastName: 'Prueba',
        email: 'ana@example.com',
        phone: '11 5555 0000',
        age: 30,
        city: 'CABA',
        experience: 'Media',
        camera: 'Sony',
        acceptedTermsAt: createdAt,
        holdExpiresAt: new Date(createdAt.getTime() + HOUR),
        createdAt,
        ...extra,
      })
      .returning();
    return row;
  };
  const run = () => app.get(PaymentReminderService).run();

  it('escribe una sola vez a quien no pagó', async () => {
    const row = await add(3);
    await run();
    await run();
    expect(sent.map((m) => m.to)).toEqual(['ana@example.com']);
    expect(sent[0].html).toContain('https://wa.me/5491161462330');
    expect(sent[0].html).toContain(`https://on-set-workshop.web.app/retomar?reserva=${row.id}`);
    const [after] = await db.select().from(registrations).where(eq(registrations.id, row.id));
    expect(after.paymentReminderSentAt).not.toBeNull();
    expect(after.status).toBe('pending_payment');
  });

  it('no escribe antes de tiempo, ni a reservas viejas, pagadas o canceladas', async () => {
    await add(1.5, { email: 'a@example.com' });
    await add(50, { email: 'b@example.com' });
    await add(3, { email: 'c@example.com', status: 'cancelled' });
    await run();
    await add(3, { email: 'd@example.com', status: 'paid' });
    await run();
    expect(sent).toHaveLength(0);
  });

  it('no escribe si la persona pagó en otro intento, aunque haya lugares', async () => {
    await db.update(events).set({ totalSeats: 12 });
    await db.update(ticketTiers).set({ seats: 12 });
    await add(5);
    await add(3, { status: 'paid' });
    await run();
    expect(sent).toHaveLength(0);
  });

  it('con varios intentos sin pagar manda un solo mail', async () => {
    await add(5);
    await add(3);
    await run();
    await run();
    expect(sent).toHaveLength(1);
  });

  it('no escribe si hay un pago en proceso o si no se puede consultar', async () => {
    await add(3);
    paymentStatus = 'in_process';
    await run();
    mpDown = true;
    await run();
    expect(sent).toHaveLength(0);
    mpDown = false;
    paymentStatus = 'rejected';
    await run();
    expect(sent).toHaveLength(1);
  });

  it('no escribe si ya no quedan lugares', async () => {
    await add(3);
    await add(4, { email: 'otra@example.com', status: 'paid' });
    await run();
    expect(sent).toHaveLength(0);
  });

  it('si el mail falla, lo reintenta en la vuelta siguiente', async () => {
    await add(3);
    mailOk = false;
    await run();
    mailOk = true;
    await run();
    expect(sent).toHaveLength(1);
  });
});
