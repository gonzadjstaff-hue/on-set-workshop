import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

const TOKEN_TTL_MS = 12 * 3_600_000;

const sha256 = (s: string) => createHash('sha256').update(s).digest();

/**
 * Acceso del panel de transferencias: una sola contraseña (ADMIN_PASSWORD) y un token firmado
 * con vencimiento. Sin ADMIN_PASSWORD el panel queda deshabilitado (todo da 401).
 * Si más adelante hay varios usuarios o roles, se reemplaza por @nestjs/authentication.
 */
@Injectable()
export class AdminAuthService {
  private readonly logger = new Logger(AdminAuthService.name);
  private readonly password: string;
  private readonly secret: Buffer;

  constructor(config: ConfigService<Env, true>) {
    this.password = config.get('ADMIN_PASSWORD', { infer: true });
    const secret = config.get('ADMIN_TOKEN_SECRET', { infer: true });
    if (!this.password) {
      this.logger.warn('ADMIN_PASSWORD vacío: el panel de transferencias está deshabilitado.');
    }
    if (this.password && secret.length < 32) {
      // Sin secreto fijo, los tokens dejan de valer al reiniciar. En producción se define en el .env.
      this.logger.warn('ADMIN_TOKEN_SECRET ausente o corto (<32): se usa uno aleatorio por arranque.');
    }
    this.secret = secret.length >= 32 ? Buffer.from(secret) : randomBytes(32);
  }

  login(password: string): { token: string; expiresAt: string } {
    // Comparación en tiempo constante sobre digests de igual largo.
    const ok = this.password !== '' && timingSafeEqual(sha256(password), sha256(this.password));
    if (!ok) throw new UnauthorizedException('Contraseña incorrecta.');
    const exp = Date.now() + TOKEN_TTL_MS;
    const body = Buffer.from(JSON.stringify({ exp })).toString('base64url');
    return { token: `${body}.${this.sign(body)}`, expiresAt: new Date(exp).toISOString() };
  }

  verify(token: string): boolean {
    const [body, sig, extra] = token.split('.');
    if (!body || !sig || extra !== undefined) return false;
    const expected = Buffer.from(this.sign(body));
    const given = Buffer.from(sig);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
    try {
      const { exp } = JSON.parse(Buffer.from(body, 'base64url').toString()) as { exp?: unknown };
      return typeof exp === 'number' && exp > Date.now();
    } catch {
      return false;
    }
  }

  private sign(body: string): string {
    return createHmac('sha256', this.secret).update(body).digest('base64url');
  }
}
