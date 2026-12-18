import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
 * Guarda comprobantes en disco local. En producción esta clase se reemplaza por
 * una implementación sobre almacenamiento de objetos (S3/R2) con la misma firma.
 */
@Injectable()
export class ReceiptStorage {
  private readonly root: string;

  constructor(config: ConfigService<Env, true>) {
    this.root = resolve(config.get('RECEIPTS_DIR', { infer: true }));
  }

  /** Devuelve la clave relativa guardada en la base de datos. */
  async save(registrationId: string, buffer: Buffer, ext: DetectedFile['ext']): Promise<string> {
    const key = `${registrationId}/${randomUUID()}.${ext}`;
    const target = resolve(this.root, key);
    if (!target.startsWith(this.root + sep)) throw new Error('Ruta de comprobante inválida');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer, { flag: 'wx' });
    return key;
  }

  /** Lee un comprobante por su clave. Devuelve null si no existe o la ruta se sale de la carpeta. */
  async read(key: string): Promise<{ buffer: Buffer; mime: string } | null> {
    const target = resolve(this.root, key);
    if (!target.startsWith(this.root + sep)) return null;
    try {
      const buffer = await readFile(target);
      const detected = detectReceiptType(buffer);
      return detected ? { buffer, mime: detected.mime } : null;
    } catch {
      return null;
    }
  }
}
