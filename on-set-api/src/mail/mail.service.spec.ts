import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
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
});
