import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';
import { CtaButton } from '../../../shared/cta-button';

@Component({
  selector: 'app-faq',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal, CtaButton],
  template: `
    <section class="section" id="faq">
      <div class="container" appReveal>
        <div class="section__head">
          <span class="eyebrow">Preguntas frecuentes</span>
          <h2>Todo lo que querés saber antes de reservar.</h2>
        </div>
        <div class="faq__list">
          @for (f of items; track f.q) {
            <details class="faq__item">
              <summary>{{ f.q }}</summary>
              <p>{{ f.a }}</p>
            </details>
          }
        </div>
        <p class="faq__closing">Si tenés alguna duda, quedamos a tu disposición</p>
        <div class="cta-row"><app-cta label="Quiero mi lugar" /></div>
      </div>
    </section>
  `,
  styles: `
    .faq__list { border-top: 2px solid var(--ink); max-width: 52rem; }
    .faq__item { border-bottom: 2px solid var(--ink); }
    summary { display: flex; justify-content: space-between; gap: 1rem; padding: 1.2rem 0; font-weight: 600; cursor: pointer; list-style: none; }
    summary::-webkit-details-marker { display: none; }
    summary::after { content: '+'; font-size: 1.4rem; line-height: 1; color: var(--red); }
    details[open] summary::after { content: '–'; }
    .faq__closing { margin: 1.5rem 0 0; font-weight: 600; }
    .faq__item p { margin: 0 0 1.2rem; max-width: 60ch; }
  `,
})
export class Faq {
  private readonly w = WORKSHOP;
  protected readonly items = [
    { q: '¿Necesito experiencia previa?', a: 'No. Se admiten principiantes. El Zoom introductorio y el video previo sirven para nivelar conceptos antes de las jornadas prácticas.' },
    { q: '¿Cuántos lugares hay?', a: `${this.w.totalSeats} lugares en total, para que la práctica sea personalizada.` },
    { q: '¿Dónde es?', a: `Las jornadas presenciales son en ${this.w.city}. La dirección exacta se informa a quienes reservan su lugar.` },
    { q: '¿Cómo puedo pagar?', a: `Con Mercado Pago (pago directo, con el medio que prefieras) o por transferencia subiendo tu comprobante, con un ${Math.round(this.w.payment.transferDiscount * 100)}% de descuento. Las transferencias se confirman dentro de las ${this.w.payment.transferConfirmationHours} horas.` },
    { q: '¿Entregan certificado?', a: 'Sí, un certificado físico de participación a nombre de cada asistente.' },
    { q: '¿Puedo arrepentirme de mi compra?', a: 'Sí. Podés ejercer tu derecho de arrepentimiento dentro del plazo que establece la ley. Más detalles en la página de arrepentimiento.' },
    { q: '¿Qué tengo que llevar?', a: '¡Solo tu cámara, memoria y batería. Nosotros te damos libreta y lapicera!' },
  ];
}
