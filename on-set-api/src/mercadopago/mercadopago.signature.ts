import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SignatureInput {
  secret: string;
  /** Cabecera `x-signature`: "ts=1704908010,v1=618c85...". */
  signatureHeader: string | undefined;
  /** Cabecera `x-request-id`. */
  requestId: string | undefined;
  /** Parámetro `data.id` de la URL. */
  dataId: string | undefined;
}

/**
 * Verifica que el aviso lo mandó Mercado Pago: HMAC-SHA256 del texto
 * `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` con la clave secreta del webhook.
 * Sin clave configurada, rechaza todo.
 */
export function verifyMercadoPagoSignature({ secret, signatureHeader, requestId, dataId }: SignatureInput): boolean {
  if (!secret || !signatureHeader) return false;

  let ts: string | undefined;
  let v1: string | undefined;
  for (const part of signatureHeader.split(',')) {
    const [key, value] = part.split('=', 2).map((x) => x?.trim());
    if (key === 'ts') ts = value;
    else if (key === 'v1') v1 = value;
  }
  if (!ts || !v1) return false;

  // Los ids alfanuméricos se firman en minúsculas.
  const id = dataId && /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifest = '';
  if (id) manifest += `id:${id};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;

  const expected = createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(v1, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
