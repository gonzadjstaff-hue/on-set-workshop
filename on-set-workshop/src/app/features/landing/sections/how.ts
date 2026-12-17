import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';

@Component({
  selector: 'app-how',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container">
        <div class="section__head">
          <span class="eyebrow">Cómo reservar tu lugar</span>
          <h2>Cuatro pasos y listo.</h2>
        </div>
        <ol class="steps">
          @for (s of steps; track s.title; let i = $index) {
            <li class="card step">
              <span class="step__num">{{ i + 1 }}</span>
              <h3>{{ s.title }}</h3>
              <p>{{ s.text }}</p>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    .steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; }
    .step__num { display: grid; place-items: center; width: 2.6rem; height: 2.6rem; margin-bottom: 1rem; border-radius: 50%; background: var(--red); color: var(--white); font-family: var(--font-display); }
    .step h3 { margin-bottom: 0.6rem; }
    .step p { margin: 0; font-size: 0.97rem; }
    @media (min-width: 700px) { .steps { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 1000px) { .steps { grid-template-columns: repeat(4, 1fr); } }
  `,
})
export class How {
  private readonly hours = WORKSHOP.payment.transferConfirmationHours;
  protected readonly steps = [
    { title: 'Completá tus datos', text: 'Nombre, contacto, ciudad, nivel de experiencia y la cámara que usás.' },
    { title: 'Elegí cómo pagar', text: 'Mercado Pago con el medio que quieras, o transferencia subiendo tu comprobante.' },
    {
      title: 'Recibí tu confirmación',
      text: `Te llega un mail. Si pagás por transferencia, confirmamos tu lugar dentro de las ${this.hours} horas.`,
    },
    { title: 'Prepará tu workshop', text: 'Accedé al video previo y sumate al Zoom introductorio del viernes 12 de marzo.' },
  ];
}
