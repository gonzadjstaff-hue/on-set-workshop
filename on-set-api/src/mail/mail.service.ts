import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import type { MailMessage } from './mail.templates.js';

/**
 * Envía mails por la API de Resend. Sin RESEND_API_KEY solo registra el mensaje en el log.
 * Nunca lanza: un mail caído no debe romper una reserva.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async send(message: MailMessage): Promise<boolean> {
    const apiKey = this.config.get('RESEND_API_KEY', { infer: true });
    if (!apiKey) {
      this.logger.log(`[sin RESEND_API_KEY] mail a ${message.to}: ${message.subject}`);
      return false;
    }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: this.config.get('MAIL_FROM', { infer: true }),
          to: [message.to],
          subject: message.subject,
          text: message.text,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        this.logger.error(`Resend respondió ${res.status} para "${message.subject}"`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.error(`No se pudo enviar "${message.subject}": ${(err as Error).message}`);
      return false;
    }
  }
}
