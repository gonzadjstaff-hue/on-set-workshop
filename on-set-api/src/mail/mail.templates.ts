import type { RegistrationRow } from '../db/schema.js';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

const clean = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
const pesos = (n: number) => `$${n.toLocaleString('es-AR')}`;

type Buyer = Pick<RegistrationRow, 'firstName' | 'lastName' | 'email' | 'price'>;
type BuyerDetail = Buyer & { id: string; phone: string; dietary?: string };

/** Al comprador: llegó el comprobante, queda en revisión manual (hasta 48 h). */
export function receiptReceivedMail(r: Buyer, eventName: string): MailMessage {
  return {
    to: r.email,
    subject: `Recibimos tu comprobante · ${eventName}`,
    text: [
      `Hola ${clean(r.firstName)},`,
      '',
      `Recibimos tu comprobante de transferencia por ${pesos(r.price)} para ${eventName}.`,
      'Lo revisamos a mano y confirmamos tu lugar dentro de las 48 horas. Te avisamos por este mismo mail.',
      '',
      'ON SET · by Antonella Garcez',
    ].join('\n'),
  };
}

/** Al comprador: pago confirmado. (Se usará desde el panel o el webhook.) */
export function paymentConfirmedMail(r: Buyer, eventName: string): MailMessage {
  return {
    to: r.email,
    subject: `Lugar confirmado · ${eventName}`,
    text: [
      `Hola ${clean(r.firstName)},`,
      '',
      `Confirmamos tu pago de ${pesos(r.price)}. Tu lugar en ${eventName} está reservado.`,
      'Más adelante te escribimos con los detalles del workshop.',
      '',
      'ON SET · by Antonella Garcez',
    ].join('\n'),
  };
}

/** A la organización: hay un comprobante nuevo para revisar. */
export function receiptAlertMail(r: BuyerDetail, to: string): MailMessage {
  return {
    to,
    subject: `Comprobante nuevo: ${clean(r.firstName)} ${clean(r.lastName)}`,
    text: [
      'Llegó un comprobante para revisar.',
      '',
      `Nombre: ${clean(r.firstName)} ${clean(r.lastName)}`,
      `Mail: ${clean(r.email)}`,
      `Teléfono: ${clean(r.phone)}`,
      ...(r.dietary ? [`Restricción alimentaria: ${clean(r.dietary)}`] : []),
      `Monto esperado: ${pesos(r.price)}`,
      `Reserva: ${r.id}`,
    ].join('\n'),
  };
}
