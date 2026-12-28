import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import type { RegistrationRow } from '../db/schema.js';
import { acceptanceRecordMail, paymentConfirmedMail, type MailMessage } from './mail.templates.js';

/**
 * Envía mails por la API transaccional de Brevo. Sin BREVO_API_KEY solo registra el mensaje en el log.
 * Nunca lanza: un mail caído no debe romper una reserva.
 * Para cambiar de proveedor solo hay que reemplazar el cuerpo de `send`.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Pago confirmado: avisa al comprador y le deja a la organización la constancia de lo que aceptó. */
  async paymentConfirmed(r: RegistrationRow, eventName: string): Promise<void> {
    const admin = this.config.get('ADMIN_NOTIFY_EMAIL', { infer: true });
    await Promise.all([
      this.send(paymentConfirmedMail(r, eventName)),
      ...(admin ? [this.send(acceptanceRecordMail(r, admin))] : []),
    ]);
  }

  async send(message: MailMessage): Promise<boolean> {
    const apiKey = this.config.get('BREVO_API_KEY', { infer: true });
    if (!apiKey) {
      this.logger.log(`[sin BREVO_API_KEY] mail a ${message.to}: ${message.subject}`);
      return false;
    }
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          sender: {
            name: this.config.get('MAIL_FROM_NAME', { infer: true }),
            email: this.config.get('MAIL_FROM_EMAIL', { infer: true }),
          },
          to: [{ email: message.to }],
          subject: message.subject,
          textContent: message.text,
          ...(message.html ? { htmlContent: message.html } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        this.logger.error(`Brevo respondió ${res.status} para "${message.subject}"`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.error(`No se pudo enviar "${message.subject}": ${(err as Error).message}`);
      return false;
    }
  }
}
