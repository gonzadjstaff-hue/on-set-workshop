import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import type { RegistrationRow } from '../db/schema.js';
import { MailService } from './mail.service.js';

const message = { to: 'ana@example.com', subject: 'Hola', text: 'Texto' };

const serviceWith = (values: Partial<Record<keyof Env, string>>) =>
  new MailService({ get: (key: keyof Env) => values[key] ?? '' } as unknown as ConfigService<Env, true>);

describe('MailService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sin API key no llama a Brevo', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await serviceWith({}).send(message)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con API key envía el mail con el remitente configurado', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201 });
    vi.stubGlobal('fetch', fetchMock);
    const ok = await serviceWith({
      BREVO_API_KEY: 'k',
      MAIL_FROM_NAME: 'ON SET',
      MAIL_FROM_EMAIL: 'hola@example.com',
    }).send(message);
    expect(ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.headers['api-key']).toBe('k');
    expect(JSON.parse(init.body)).toMatchObject({
      sender: { name: 'ON SET', email: 'hola@example.com' },
      to: [{ email: 'ana@example.com' }],
      subject: 'Hola',
    });
  });

  it('si Brevo falla o la red se cae, devuelve false sin lanzar', async () => {
    const svc = serviceWith({ BREVO_API_KEY: 'k' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    expect(await svc.send(message)).toBe(false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('red caída')));
    expect(await svc.send(message)).toBe(false);
  });

  describe('al confirmarse un pago', () => {
    const row = {
      id: 'reserva-1',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      phone: '11 5555 0000',
      price: 280000,
      acceptedTermsAt: new Date('2026-12-28T21:24:49Z'),
      paidAt: new Date('2026-12-28T21:30:00Z'),
      acceptMarketing: false,
      mpPaymentId: '222',
    } as RegistrationRow;

    const sent = async (values: Partial<Record<keyof Env, string>>, r = row) => {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201 });
      vi.stubGlobal('fetch', fetchMock);
      await serviceWith({ BREVO_API_KEY: 'k', ...values }).paymentConfirmed(r, 'ON SET');
      return fetchMock.mock.calls.map(
        (c) => JSON.parse((c[1] as { body: string }).body) as { to: { email: string }[]; subject: string; textContent: string },
      );
    };

    it('avisa al comprador y manda la constancia a la organización', async () => {
      const [buyer, record, ...rest] = await sent({ ADMIN_NOTIFY_EMAIL: 'admin@example.com' });
      expect(rest).toHaveLength(0);
      expect(buyer.to).toEqual([{ email: 'ana@example.com' }]);
      expect(record.to).toEqual([{ email: 'admin@example.com' }]);
      expect(record.subject).toContain('Ana Pérez');
      expect(record.textContent).toMatch(/Aceptó los términos: 28\/12\/26, 18:24:49/);
      expect(record.textContent).toContain('Recibir novedades: No aceptó');
      expect(record.textContent).toContain('4. Autorización de uso de imagen');
    });

    it('la constancia refleja si aceptó recibir novedades', async () => {
      const [, record] = await sent({ ADMIN_NOTIFY_EMAIL: 'admin@example.com' }, { ...row, acceptMarketing: true });
      expect(record.textContent).toContain('Recibir novedades: Sí, aceptó');
    });

    it('sin mail de la organización solo avisa al comprador', async () => {
      const mails = await sent({});
      expect(mails.map((m) => m.to[0].email)).toEqual(['ana@example.com']);
    });
  });
});
