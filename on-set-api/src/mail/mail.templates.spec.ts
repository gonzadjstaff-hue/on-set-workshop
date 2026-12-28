import { paymentConfirmedMail } from './mail.templates.js';

const buyer = { firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.com', price: 250000 };

describe('plantillas de mail', () => {
  it('incluyen versión HTML y de texto con el monto', () => {
    const m = paymentConfirmedMail(buyer, 'ON SET');
    expect(m.html).toContain('<!DOCTYPE html>');
    expect(m.html).toContain('ON SET');
    expect(m.text).toContain('250.000');
  });

  it('el pago confirmado incluye los términos aceptados y el contacto', () => {
    const m = paymentConfirmedMail(buyer, 'ON SET');
    for (const url of ['https://on-set-workshop.web.app/terminos', 'https://wa.me/5491161462330']) {
      expect(m.html).toContain(`href="${url}"`);
      expect(m.text).toContain(url);
    }
  });

  it('escapan el HTML que escribe el comprador', () => {
    const m = paymentConfirmedMail({ ...buyer, firstName: '<script>alert(1)</script>' }, 'ON SET');
    expect(m.html).not.toContain('<script>');
    expect(m.html).toContain('&lt;script&gt;');
  });
});

describe('mails de arrepentimiento', () => {
  const data = { code: 'ARR-ABCD2345', fullName: 'Ana Pérez', email: 'ana@example.com', phone: '11 5555 0000', matched: true };

  it('incluyen el código en asunto, texto y HTML', async () => {
    const { withdrawalReceivedMail } = await import('./mail.templates.js');
    const m = withdrawalReceivedMail(data);
    expect(m.subject).toContain('ARR-ABCD2345');
    expect(m.text).toContain('ARR-ABCD2345');
    expect(m.html).toContain('ARR-ABCD2345');
  });

  it('escapan el nombre en el aviso interno', async () => {
    const { withdrawalAlertMail } = await import('./mail.templates.js');
    const m = withdrawalAlertMail({ ...data, fullName: '<b>x</b>' }, 'admin@example.com');
    expect(m.html).not.toContain('<b>x</b>');
  });
});
