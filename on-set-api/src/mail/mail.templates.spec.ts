import { paymentConfirmedMail, receiptAlertMail, receiptReceivedMail } from './mail.templates.js';

const buyer = { firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.com', price: 250000 };

describe('plantillas de mail', () => {
  it('incluyen versión HTML y de texto con el monto', () => {
    for (const m of [receiptReceivedMail(buyer, 'ON SET'), paymentConfirmedMail(buyer, 'ON SET')]) {
      expect(m.html).toContain('<!DOCTYPE html>');
      expect(m.html).toContain('ON SET');
      expect(m.text).toContain('250.000');
    }
  });

  it('escapan el HTML que escribe el comprador', () => {
    const m = receiptAlertMail(
      { ...buyer, firstName: '<script>alert(1)</script>', id: 'x', phone: '11', dietary: '"><img src=x>' },
      'admin@example.com',
    );
    expect(m.html).not.toContain('<script>');
    expect(m.html).not.toContain('<img');
    expect(m.html).toContain('&lt;script&gt;');
  });
});
