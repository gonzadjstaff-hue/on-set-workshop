import { createHmac } from 'node:crypto';
import { verifyMercadoPagoSignature } from './mercadopago.signature.js';

const secret = 'clave-de-prueba';
const sign = (manifest: string) => createHmac('sha256', secret).update(manifest).digest('hex');

describe('verifyMercadoPagoSignature', () => {
  const base = { secret, requestId: 'req-1', dataId: '123456' };

  it('acepta una firma correcta', () => {
    const v1 = sign('id:123456;request-id:req-1;ts:1700000000;');
    expect(verifyMercadoPagoSignature({ ...base, signatureHeader: `ts=1700000000,v1=${v1}` })).toBe(true);
  });

  it('firma en minúsculas los ids alfanuméricos', () => {
    const v1 = sign('id:abc123;request-id:req-1;ts:1700000000;');
    expect(
      verifyMercadoPagoSignature({ ...base, dataId: 'ABC123', signatureHeader: `ts=1700000000,v1=${v1}` }),
    ).toBe(true);
  });

  it('rechaza si cambia el id del pago', () => {
    const v1 = sign('id:123456;request-id:req-1;ts:1700000000;');
    expect(verifyMercadoPagoSignature({ ...base, dataId: '999', signatureHeader: `ts=1700000000,v1=${v1}` })).toBe(false);
  });

  it('rechaza una firma de otra clave', () => {
    const v1 = createHmac('sha256', 'otra').update('id:123456;request-id:req-1;ts:1700000000;').digest('hex');
    expect(verifyMercadoPagoSignature({ ...base, signatureHeader: `ts=1700000000,v1=${v1}` })).toBe(false);
  });

  it('rechaza sin clave configurada, sin cabecera o con cabecera mal formada', () => {
    const v1 = sign('id:123456;request-id:req-1;ts:1700000000;');
    expect(verifyMercadoPagoSignature({ ...base, secret: '', signatureHeader: `ts=1700000000,v1=${v1}` })).toBe(false);
    expect(verifyMercadoPagoSignature({ ...base, signatureHeader: undefined })).toBe(false);
    expect(verifyMercadoPagoSignature({ ...base, signatureHeader: 'basura' })).toBe(false);
    expect(verifyMercadoPagoSignature({ ...base, signatureHeader: 'ts=1700000000' })).toBe(false);
  });
});
