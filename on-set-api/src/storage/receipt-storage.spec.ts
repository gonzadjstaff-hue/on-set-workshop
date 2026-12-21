import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { ReceiptStorage } from './receipt-storage.js';

const PDF = Buffer.from('%PDF-1.4 contenido de prueba');

const storageWith = (values: Partial<Record<keyof Env, string>>) =>
  new ReceiptStorage({ get: (key: keyof Env) => values[key] ?? '' } as unknown as ConfigService<Env, true>);

const remote = {
  SUPABASE_URL: 'https://proyecto.supabase.co/',
  SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_abc',
  SUPABASE_RECEIPTS_BUCKET: 'receipts',
};

describe('ReceiptStorage (Supabase)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sube al bucket privado con la clave en apikey', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const key = await storageWith(remote).save('reg-1', PDF, 'pdf');
    const [url, init] = fetchMock.mock.calls[0] as [string, { method: string; headers: Record<string, string> }];
    expect(key).toMatch(/^reg-1\/.+\.pdf$/);
    expect(url).toBe(`https://proyecto.supabase.co/storage/v1/object/receipts/${key}`);
    expect(init.method).toBe('POST');
    expect(init.headers.apikey).toBe('sb_secret_abc');
    expect(init.headers.Authorization).toBeUndefined();
    expect(init.headers['Content-Type']).toBe('application/pdf');
  });

  it('si Supabase rechaza la subida, lanza', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }));
    await expect(storageWith(remote).save('reg-1', PDF, 'pdf')).rejects.toThrow('400');
  });

  it('lee el archivo y detecta el tipo real; null si no existe', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array(PDF).buffer }));
    expect(await storageWith(remote).read('reg-1/a.pdf')).toMatchObject({ mime: 'application/pdf' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    expect(await storageWith(remote).read('reg-1/a.pdf')).toBeNull();
  });

  it('rechaza claves con ..', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await storageWith(remote).read('../otro/a.pdf')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('ReceiptStorage.remove', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('borra del bucket y no lanza aunque falle', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('red caída'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(storageWith(remote).remove('reg-1/a.pdf')).resolves.toBeUndefined();
    const [, init] = fetchMock.mock.calls[0] as [string, { method: string }];
    expect(init.method).toBe('DELETE');
  });
});
