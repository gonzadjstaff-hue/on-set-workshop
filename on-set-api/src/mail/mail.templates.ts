import type { RegistrationRow } from '../db/schema.js';
import { renderMail } from './mail.layout.js';

export interface MailMessage {
  to: string;
  subject: string;
  /** Versión en texto plano (respaldo para clientes que no muestran HTML). */
  text: string;
  html?: string;
}

const clean = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
const pesos = (n: number) => `$${n.toLocaleString('es-AR')}`;

type Buyer = Pick<RegistrationRow, 'firstName' | 'lastName' | 'email' | 'price'>;
type BuyerDetail = Buyer & { id: string; phone: string; dietary?: string };

/** Al comprador: llegó el comprobante, queda en revisión manual (hasta 48 h). */
export function receiptReceivedMail(r: Buyer, eventName: string): MailMessage {
  const name = clean(r.firstName);
  const paragraphs = [
    `Hola ${name},`,
    `Recibimos tu comprobante de transferencia por ${pesos(r.price)} para ${eventName}.`,
    'Lo revisamos a mano y confirmamos tu lugar dentro de las 48 horas. Te avisamos por este mismo mail.',
  ];
  return {
    to: r.email,
    subject: `Recibimos tu comprobante · ${eventName}`,
    text: [...paragraphs.flatMap((p) => [p, '']), 'ON SET · by Antonella Garcez'].join('\n'),
    html: renderMail({
      preheader: 'Lo revisamos y confirmamos tu lugar dentro de las 48 horas.',
      eyebrow: 'Comprobante recibido',
      title: 'Ya tenemos tu comprobante',
      paragraphs,
      rows: [
        { label: 'Monto', value: pesos(r.price) },
        { label: 'Estado', value: 'En revisión (hasta 48 h)' },
      ],
      note: 'No hace falta que hagas nada más. Cuando confirmemos el pago te escribimos por acá.',
    }),
  };
}

/** Al comprador: pago confirmado. (Se dispara al confirmar en el panel o por el webhook.) */
export function paymentConfirmedMail(r: Buyer, eventName: string): MailMessage {
  const name = clean(r.firstName);
  const paragraphs = [
    `Hola ${name},`,
    `Confirmamos tu pago de ${pesos(r.price)}. Tu lugar en ${eventName} está reservado.`,
    'Más adelante te escribimos con los detalles del workshop.',
  ];
  return {
    to: r.email,
    subject: `Lugar confirmado · ${eventName}`,
    text: [...paragraphs.flatMap((p) => [p, '']), 'ON SET · by Antonella Garcez'].join('\n'),
    html: renderMail({
      preheader: 'Tu lugar en el workshop está reservado.',
      eyebrow: 'Lugar confirmado',
      title: '¡Nos vemos en el set!',
      paragraphs,
      rows: [
        { label: 'Pago confirmado', value: pesos(r.price) },
        { label: 'Estado', value: 'Lugar reservado' },
      ],
    }),
  };
}

/** A la organización: hay un comprobante nuevo para revisar. */
export function receiptAlertMail(r: BuyerDetail, to: string): MailMessage {
  const fullName = `${clean(r.firstName)} ${clean(r.lastName)}`;
  const rows = [
    { label: 'Nombre', value: fullName },
    { label: 'Mail', value: clean(r.email) },
    { label: 'Teléfono', value: clean(r.phone) },
    ...(r.dietary ? [{ label: 'Restricción alimentaria', value: clean(r.dietary) }] : []),
    { label: 'Monto esperado', value: pesos(r.price) },
    { label: 'Reserva', value: r.id },
  ];
  return {
    to,
    subject: `Comprobante nuevo: ${fullName}`,
    text: ['Llegó un comprobante para revisar.', '', ...rows.map((x) => `${x.label}: ${x.value}`)].join('\n'),
    html: renderMail({
      preheader: `${fullName} subió un comprobante por ${pesos(r.price)}.`,
      eyebrow: 'Aviso interno',
      title: 'Comprobante nuevo para revisar',
      paragraphs: ['Llegó un comprobante de transferencia. Revisalo en el panel y confirmá o cancelá la reserva.'],
      rows,
    }),
  };
}

/** A la organización: algo del cobro automático requiere atención manual. */
export function adminNoticeMail(to: string, subject: string, paragraphs: string[], rows: { label: string; value: string }[] = []): MailMessage {
  return {
    to,
    subject: clean(subject),
    text: [...paragraphs, '', ...rows.map((x) => `${x.label}: ${x.value}`)].join('\n'),
    html: renderMail({
      preheader: clean(subject),
      eyebrow: 'Aviso interno',
      title: clean(subject),
      paragraphs,
      rows,
    }),
  };
}

interface WithdrawalMailData {
  code: string;
  fullName: string;
  email: string;
  phone: string;
  /** true si el mail coincide con una reserva existente. */
  matched: boolean;
}

/** Al participante: recibimos su solicitud de arrepentimiento. */
export function withdrawalReceivedMail(d: WithdrawalMailData): MailMessage {
  const paragraphs = [
    `Hola ${clean(d.fullName)},`,
    'Recibimos tu solicitud de arrepentimiento. Este es el código de identificación de tu trámite:',
    d.code,
    'Dentro de las 24 horas te escribimos con la información para gestionar el reintegro, cuando corresponda.',
  ];
  return {
    to: d.email,
    subject: `Recibimos tu solicitud de arrepentimiento · ${d.code}`,
    text: [...paragraphs.flatMap((p) => [p, '']), 'ON SET · by Antonella Garcez'].join('\n'),
    html: renderMail({
      preheader: `Tu código de solicitud: ${d.code}`,
      eyebrow: 'Arrepentimiento',
      title: 'Recibimos tu solicitud',
      paragraphs: [paragraphs[0], paragraphs[1], paragraphs[3]],
      rows: [{ label: 'Código', value: d.code }],
      note: 'Guardá este código para cualquier consulta sobre tu trámite.',
    }),
  };
}

/** A la organización: llegó una solicitud de arrepentimiento. */
export function withdrawalAlertMail(d: WithdrawalMailData, to: string): MailMessage {
  const rows = [
    { label: 'Código', value: d.code },
    { label: 'Nombre', value: clean(d.fullName) },
    { label: 'Mail', value: clean(d.email) },
    { label: 'Teléfono', value: clean(d.phone) },
    { label: 'Reserva encontrada', value: d.matched ? 'Sí (mismo mail)' : 'No hay reserva con ese mail' },
  ];
  return {
    to,
    subject: `Arrepentimiento nuevo: ${clean(d.fullName)} · ${d.code}`,
    text: ['Llegó una solicitud de arrepentimiento.', '', ...rows.map((x) => `${x.label}: ${x.value}`)].join('\n'),
    html: renderMail({
      preheader: `${clean(d.fullName)} solicitó el arrepentimiento (${d.code}).`,
      eyebrow: 'Aviso interno',
      title: 'Solicitud de arrepentimiento',
      paragraphs: ['Hay que responderle dentro de las 24 horas con la información del reintegro.'],
      rows,
    }),
  };
}
