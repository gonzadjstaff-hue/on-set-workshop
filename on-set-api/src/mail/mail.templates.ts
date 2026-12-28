import type { RegistrationRow } from '../db/schema.js';
import { renderMail, type MailInline } from './mail.layout.js';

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

/** Cronograma que se le recuerda a quien ya pagó. Tiene que coincidir con el de la página (workshop.config.ts). */
const SCHEDULE = [
  { label: 'Vie 12/03 · 18:00', value: 'Encuentro introductorio por Zoom' },
  { label: 'Sáb 13/03 · 16:00 a 19:00', value: 'Práctica en exteriores, Palermo' },
  { label: 'Dom 14/03 · 11:00 a 17:00', value: 'Estudio en Estudio Fan, con coffee break' },
];

const TERMS_URL = 'https://on-set-workshop.web.app/terminos';
/** El mismo WhatsApp de consultas de la página (workshop.config.ts). */
const WHATSAPP_URL = 'https://wa.me/5491161462330';

/** Constancia de los términos que la persona aceptó al inscribirse. */
const TERMS_NOTICE: MailInline[][] = [
  [
    'Te compartimos los ',
    { label: 'términos y condiciones', href: TERMS_URL },
    ' que aceptaste al inscribirte, que incluyen la autorización de uso de imagen.',
  ],
  ['Ante cualquier duda o inconveniente, ', { label: 'escribinos por WhatsApp', href: WHATSAPP_URL }, ' y te ayudamos.'],
];

const inlineText = (parts: MailInline[]) => parts.map((x) => (typeof x === 'string' ? x : `${x.label} (${x.href})`)).join('');

/** Al comprador: pago confirmado. (Se dispara al confirmar en el panel o por el webhook.) */
export function paymentConfirmedMail(r: Buyer, eventName: string): MailMessage {
  const name = clean(r.firstName);
  const paragraphs = [
    `Hola ${name},`,
    `¡Ya está! Confirmamos tu pago de ${pesos(r.price)} y tu lugar en ${eventName} es tuyo.`,
    'Estas son las fechas de marzo de 2027, para que las agendes:',
  ];
  const note = 'Antes del workshop te vamos a enviar por mail el link de Zoom, las direcciones y los puntos de encuentro.';
  return {
    to: r.email,
    subject: `Lugar confirmado · ${eventName}`,
    text: [...paragraphs, '', ...SCHEDULE.map((x) => `${x.label}: ${x.value}`), '', note, '', ...TERMS_NOTICE.map(inlineText), '', 'ON SET · by Antonella Garcez'].join('\n'),
    html: renderMail({
      preheader: 'Tu lugar está confirmado. Guardá las fechas.',
      eyebrow: 'Lugar confirmado',
      title: '¡Nos vemos en el set!',
      paragraphs,
      rows: [...SCHEDULE, { label: 'Pago confirmado', value: pesos(r.price) }],
      note,
      footer: TERMS_NOTICE,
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
