import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

export interface DetectedFile {
  ext: 'jpg' | 'png' | 'webp' | 'pdf';
  mime: string;
}

/** Detecta el tipo real por los primeros bytes: no se confía en el nombre ni en el Content-Type. */
export function detectReceiptType(buf: Buffer): DetectedFile | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

/**
 * Guarda comprobantes en un bucket privado de Supabase Storage si hay SUPABASE_URL y clave;
 * si no, en disco local (desarrollo y tests). Misma firma en los dos casos.
 */
@Injectable()
export class ReceiptStorage {
  private readonly root: string;
  private readonly remote: { baseUrl: string; headers: Record<string, string> } | null;

  constructor(config: ConfigService<Env, true>) {
    this.root = resolve(config.get('RECEIPTS_DIR', { infer: true }));
    const url = config.get('SUPABASE_URL', { infer: true });
    const key = config.get('SUPABASE_SERVICE_ROLE_KEY', { infer: true });
    const bucket = config.get('SUPABASE_RECEIPTS_BUCKET', { infer: true });
    if (url && key) {
      // Las claves nuevas (sb_secret_...) no son JWT: solo van en `apikey`.
      const headers: Record<string, string> = { apikey: key };
      if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
      this.remote = { baseUrl: `${url.replace(/\/+$/, '')}/storage/v1/object/${encodeURIComponent(bucket)}`, headers };
    } else {
      this.remote = null;
    }
  }

  private remoteUrl(key: string): string {
    return `${this.remote!.baseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
  }

  /** Devuelve la clave relativa guardada en la base de datos. */
  async save(registrationId: string, buffer: Buffer, ext: DetectedFile['ext']): Promise<string> {
    const key = `${registrationId}/${randomUUID()}.${ext}`;
    if (this.remote) {
      const detected = detectReceiptType(buffer);
      const res = await fetch(this.remoteUrl(key), {
        method: 'POST',
        headers: { ...this.remote.headers, 'Content-Type': detected?.mime ?? 'application/octet-stream', 'x-upsert': 'false' },
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`Supabase Storage respondió ${res.status} al guardar el comprobante`);
      return key;
    }
    const target = resolve(this.root, key);
    if (!target.startsWith(this.root + sep)) throw new Error('Ruta de comprobante inválida');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer, { flag: 'wx' });
    return key;
  }

  /** Borra un comprobante (por ejemplo, si no se pudo registrar en la base). Nunca lanza. */
  async remove(key: string): Promise<void> {
    try {
      if (this.remote) {
        if (key.split('/').includes('..')) return;
        await fetch(this.remoteUrl(key), { method: 'DELETE', headers: this.remote.headers, signal: AbortSignal.timeout(15_000) });
      } else {
        const target = resolve(this.root, key);
        if (target.startsWith(this.root + sep)) await rm(target, { force: true });
      }
    } catch {
      // Un archivo suelto no debe tapar el error original.
    }
  }

  /** Lee un comprobante por su clave. Devuelve null si no existe o no es un archivo válido. */
  async read(key: string): Promise<{ buffer: Buffer; mime: string } | null> {
    try {
      let buffer: Buffer;
      if (this.remote) {
        if (key.split('/').includes('..')) return null;
        const res = await fetch(this.remoteUrl(key), { headers: this.remote.headers, signal: AbortSignal.timeout(30_000) });
        if (!res.ok) return null;
        buffer = Buffer.from(await res.arrayBuffer());
      } else {
        const target = resolve(this.root, key);
        if (!target.startsWith(this.root + sep)) return null;
        buffer = await readFile(target);
      }
      const detected = detectReceiptType(buffer);
      return detected ? { buffer, mime: detected.mime } : null;
    } catch {
      return null;
    }
  }
}
