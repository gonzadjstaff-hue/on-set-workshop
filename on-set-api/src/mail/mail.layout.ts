/** Escapa texto de usuario antes de meterlo en HTML. */
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const RED = '#B50909';
const INK = '#171717';
const CREAM = '#F2EDE3';

// Solo fuentes del sistema: se ven parecido en Gmail, Outlook, Apple Mail y Android.
const DISPLAY = "'Arial Black',Arial,Helvetica,sans-serif";
const BODY = "Arial,Helvetica,sans-serif";

export interface MailRow {
  label: string;
  value: string;
}

/** Tramo de un párrafo: texto plano o enlace. */
export type MailInline = string | { label: string; href: string };

export interface MailLayoutOptions {
  /** Texto que se ve como vista previa en la bandeja de entrada. */
  preheader: string;
  /** Etiqueta chica arriba del título, por ejemplo "COMPROBANTE RECIBIDO". */
  eyebrow: string;
  title: string;
  /** Párrafos ya en texto plano (se escapan acá). */
  paragraphs: string[];
  /** Filas de datos opcionales (detalle de la reserva). */
  rows?: MailRow[];
  /** Cierre en cursiva debajo del contenido. */
  note?: string;
  /** Botón principal, debajo de los párrafos. */
  action?: { label: string; href: string };
  /** Párrafos finales que admiten enlaces. */
  footer?: MailInline[][];
}

/** Plantilla común de todos los mails: cabecera roja, tarjeta clara, pie oscuro. */
export function renderMail(o: MailLayoutOptions): string {
  const paragraphs = o.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-family:${BODY};font-size:16px;line-height:1.6;color:${INK};">${esc(p)}</p>`)
    .join('');

  const rows = o.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;background:${CREAM};border-radius:8px;">
        ${o.rows
          .map(
            (r, i) => `<tr>
          <td style="padding:12px 18px;${i > 0 ? 'border-top:1px solid #DDD5C5;' : ''}font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6B6558;width:42%;">${esc(r.label)}</td>
          <td style="padding:12px 18px;${i > 0 ? 'border-top:1px solid #DDD5C5;' : ''}font-family:${BODY};font-size:15px;font-weight:600;color:${INK};">${esc(r.value)}</td>
        </tr>`,
          )
          .join('')}
      </table>`
    : '';

  const note = o.note
    ? `<p style="margin:20px 0 0;font-family:${BODY};font-size:14px;line-height:1.6;color:#6B6558;">${esc(o.note)}</p>`
    : '';

  const action = o.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;"><tr><td bgcolor="${RED}" style="background:${RED};border-radius:8px;">
        <a href="${esc(o.action.href)}" style="display:inline-block;padding:14px 26px;font-family:${BODY};font-size:16px;font-weight:700;color:#FFFFFF;text-decoration:none;">${esc(o.action.label)}</a>
      </td></tr></table>`
    : '';

  const footer = (o.footer ?? [])
    .map((parts, i) => {
      const content = parts
        .map((x) => (typeof x === 'string' ? esc(x) : `<a href="${esc(x.href)}" style="color:${RED};font-weight:600;">${esc(x.label)}</a>`))
        .join('');
      const top = i === 0 ? 'margin:20px 0 0;padding-top:20px;border-top:1px solid #DDD5C5;' : 'margin:10px 0 0;';
      return `<p style="${top}font-family:${BODY};font-size:14px;line-height:1.6;color:#6B6558;">${content}</p>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(o.title)}</title>
</head>
<body bgcolor="${CREAM}" style="margin:0;padding:0;background:${CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CREAM}" style="background:${CREAM};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td bgcolor="${RED}" style="background:${RED};border-radius:12px 12px 0 0;padding:28px 32px;">
        <div style="font-family:${DISPLAY};font-size:30px;letter-spacing:1px;color:#FFFFFF;line-height:1;">ON SET</div>
        <div style="font-family:${BODY};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#F6C9C9;margin-top:8px;">by Antonella Garcez</div>
      </td></tr>
      <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;padding:36px 32px 32px;">
        <div style="font-family:${BODY};font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${RED};margin-bottom:10px;">${esc(o.eyebrow)}</div>
        <h1 style="margin:0 0 22px;font-family:${DISPLAY};font-size:28px;line-height:1.15;color:${INK};font-weight:900;">${esc(o.title)}</h1>
        ${paragraphs}
        ${action}
        ${rows}
        ${note}
        ${footer}
      </td></tr>
      <tr><td bgcolor="${INK}" style="background:${INK};border-radius:0 0 12px 12px;padding:22px 32px;">
        <div style="font-family:${DISPLAY};font-size:14px;letter-spacing:1px;color:#FFFFFF;">ON SET</div>
        <div style="font-family:${BODY};font-size:12px;line-height:1.5;color:#A8A29E;margin-top:6px;">Workshop de fotografía presencial · Buenos Aires</div>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
