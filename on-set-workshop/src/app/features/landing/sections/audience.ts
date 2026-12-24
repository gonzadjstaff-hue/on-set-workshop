import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CtaButton } from '../../../shared/cta-button';

@Component({
  selector: 'app-audience',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal, CtaButton],
  template: `
    <section class="section section--cream">
      <div class="container" appReveal>
        <div class="section__head">
          <span class="eyebrow">¿Es para vos?</span>
          <h2>Fijate si este workshop es tu próximo paso.</h2>
        </div>
        <div class="cols">
          <div class="card">
            <h3>Es para vos si…</h3>
            <ul class="list list--yes">
              @for (i of yes; track i) {
                <li>{{ i }}</li>
              }
            </ul>
          </div>
          <div class="card">
            <h3>No es para vos si…</h3>
            <ul class="list list--no">
              @for (i of no; track i) {
                <li>{{ i }}</li>
              }
            </ul>
          </div>
        </div>
        <div class="cta-row"><app-cta label="Es para mí, reservo mi lugar" /></div>
      </div>
    </section>
  `,
  styles: `
    .cols { display: grid; gap: 1.25rem; }
    .card h3 { margin-bottom: 1.2rem; }
    .list { display: grid; gap: 0.8rem; }
    .list li { padding-left: 2rem; position: relative; }
    .list li::before { position: absolute; left: 0; font-weight: 700; font-size: 1.1rem; }
    .list--yes li::before { content: '✓'; color: var(--red); }
    .list--no li::before { content: '✕'; color: var(--muted); }
    @media (min-width: 800px) { .cols { grid-template-columns: 1fr 1fr; } }
  `,
})
export class Audience {
  protected readonly yes = [
    'Querés aprender a trabajar con marcas',
    'Querés organizar tus propias producciones de moda',
    'Estás empezando: se admiten principiantes',
    'Ya tenés experiencia, pero querés subir el nivel',
    'Querés fotos propias para potenciar tu portfolio',
  ];
  protected readonly no = [
    'Buscás una promesa de ingresos garantizados',
    'Querés una propuesta 100% online: las jornadas principales son presenciales',
    'No podés asistir al sábado 13 y al domingo 14 de marzo',
    'Esperás solo teoría, sin práctica',
  ];
}
