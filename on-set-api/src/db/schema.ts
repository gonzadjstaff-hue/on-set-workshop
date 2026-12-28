import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const modalityEnum = pgEnum('modality', ['in_person', 'online', 'hybrid']);
export const eventStatusEnum = pgEnum('event_status', ['draft', 'open', 'closed']);
export const registrationStatusEnum = pgEnum('registration_status', [
  'pending_payment',
  'receipt_submitted',
  'paid',
  'cancelled',
]);
export const paymentMethodEnum = pgEnum('payment_method', ['mercadopago', 'transfer']);

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** Una edición del workshop. Reutilizar la página = crear otra edición. */
export const events = pgTable('events', {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  modality: modalityEnum().notNull().default('in_person'),
  city: text(),
  totalSeats: integer().notNull(),
  status: eventStatusEnum().notNull().default('draft'),
  createdAt: createdAt(),
});

/** Tramos de venta (preventa, regular…). Se llenan por `position` ascendente. */
export const ticketTiers = pgTable(
  'ticket_tiers',
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid().notNull().references(() => events.id, { onDelete: 'cascade' }),
    code: text().notNull(),
    label: text().notNull(),
    /** Pesos argentinos enteros. */
    price: integer().notNull(),
    seats: integer().notNull(),
    position: integer().notNull(),
    endsAt: timestamp({ withTimezone: true }),
  },
  (t) => [unique().on(t.eventId, t.code)],
);

/** Contactos capturados antes de pagar. */
export const leads = pgTable(
  'leads',
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid().notNull().references(() => events.id, { onDelete: 'cascade' }),
    firstName: text().notNull(),
    lastName: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    acceptMarketing: boolean().notNull().default(false),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [unique().on(t.eventId, t.email)],
);

export const registrations = pgTable(
  'registrations',
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid().notNull().references(() => events.id),
    tierId: uuid().notNull().references(() => ticketTiers.id),
    status: registrationStatusEnum().notNull().default('pending_payment'),
    method: paymentMethodEnum().notNull(),
    /** Precio acordado al momento de reservar (no cambia si cambia el tramo). */
    price: integer().notNull(),
    firstName: text().notNull(),
    lastName: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    age: integer().notNull(),
    city: text().notNull(),
    experience: text().notNull(),
    camera: text().notNull(),
    /** Restricción alimentaria (texto libre, puede quedar vacío). */
    dietary: text().notNull().default(''),
    acceptedTermsAt: timestamp({ withTimezone: true }).notNull(),
    acceptMarketing: boolean().notNull().default(false),
    /** Mientras el pago esté pendiente, el lugar se reserva hasta esta fecha. */
    holdExpiresAt: timestamp({ withTimezone: true }).notNull(),
    /** Id del pago aprobado en Mercado Pago (también evita confirmar dos veces el mismo aviso). */
    mpPaymentId: text().unique(),
    receiptKey: text(),
    receiptSubmittedAt: timestamp({ withTimezone: true }),
    paidAt: timestamp({ withTimezone: true }),
    /** Cuándo se le ofreció ayuda por no haber completado el pago (una sola vez por persona). */
    paymentReminderSentAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.eventId, t.status), index().on(t.eventId, t.email)],
);

/** Solicitudes del botón de arrepentimiento. El código único se le informa a la persona por mail. */
export const withdrawals = pgTable(
  'withdrawals',
  {
    id: uuid().primaryKey().defaultRandom(),
    code: text().notNull().unique(),
    eventId: uuid().notNull().references(() => events.id),
    /** Reserva que coincide por mail, si existe (puede ser null). */
    registrationId: uuid().references(() => registrations.id),
    fullName: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.email)],
);

export type EventRow = typeof events.$inferSelect;
export type TicketTierRow = typeof ticketTiers.$inferSelect;
export type RegistrationRow = typeof registrations.$inferSelect;
