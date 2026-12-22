import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { randomInt } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { registrations, withdrawals } from '../db/schema.js';
import { EventsService } from '../events/events.service.js';
import { MailService } from '../mail/mail.service.js';
import { withdrawalAlertMail, withdrawalReceivedMail } from '../mail/mail.templates.js';
import type { CreateWithdrawalInput } from './withdrawals.schema.js';

// Sin caracteres que se confunden (0/O, 1/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Código legible, por ejemplo ARR-7K2M9QXA. */
export function generateWithdrawalCode(): string {
  let out = '';
  for (let i = 0; i < 8; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `ARR-${out}`;
}

@Injectable()
export class WithdrawalsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly events: EventsService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async create(input: CreateWithdrawalInput): Promise<{ code: string }> {
    const event = await this.events.findOpenEvent();
    const [registration] = await this.db
      .select({ id: registrations.id })
      .from(registrations)
      .where(and(eq(registrations.eventId, event.id), eq(registrations.email, input.email)))
      .orderBy(desc(registrations.createdAt))
      .limit(1);

    // El código es único en la base: si choca (muy improbable) se genera otro.
    let code = generateWithdrawalCode();
    for (let attempt = 0; ; attempt++) {
      try {
        await this.db.insert(withdrawals).values({
          code,
          eventId: event.id,
          registrationId: registration?.id ?? null,
          ...input,
        });
        break;
      } catch (err) {
        if (attempt >= 4 || !String((err as { message?: string }).message).includes('withdrawals_code_unique')) {
          throw err;
        }
        code = generateWithdrawalCode();
      }
    }

    // Mails en segundo plano: la solicitud ya quedó guardada.
    const data = { ...input, code, matched: Boolean(registration) };
    void (async () => {
      await this.mail.send(withdrawalReceivedMail(data));
      const admin = this.config.get('ADMIN_NOTIFY_EMAIL', { infer: true });
      if (admin) await this.mail.send(withdrawalAlertMail(data, admin));
    })().catch(() => undefined);

    return { code };
  }
}
