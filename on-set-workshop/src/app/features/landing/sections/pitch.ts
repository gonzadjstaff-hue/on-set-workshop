import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-pitch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal],
  template: `
    <section class="section">
      <div class="container pitch" appReveal>
        <div>
          <span class="eyebrow">De qué se trata</span>
          <h2>Creá una producción de moda desde cero.</h2>
        </div>
        <div>
          <p class="lead">
            Un workshop intensivo para aprender a crear una producción fotográfica completa. Desde la captación
            de clientes hasta la edición.
          </p>
          <p class="pitch__strong">
            PRACTICÁS EN PRODUCCIONES DE MODA REALES Y TE LLEVÁS FOTOGRAFÍAS PROPIAS PARA POTENCIAR TU PORTFOLIO.
          </p>
          <ul class="pitch__list">
            @for (b of benefits; track b) {
              <li>{{ b }}</li>
            }
          </ul>
        </div>
      </div>
    </section>
  `,
  styles: `
    .pitch { display: grid; gap: 2rem; }
    .pitch__strong { margin: 1.25rem 0 0; font-weight: 800; }
    .pitch__list { display: grid; gap: 0.7rem; margin-top: 1.5rem; }
    .pitch__list li { padding-left: 1.6rem; position: relative; font-weight: 500; }
    .pitch__list li::before { content: ''; position: absolute; left: 0; top: 0.6em; width: 0.7rem; height: 0.7rem; border-radius: 50%; background: var(--red); }
    @media (min-width: 900px) { .pitch { grid-template-columns: 1fr 1.1fr; gap: 4rem; } }
  `,
})
export class Pitch {
  protected readonly benefits = [
    'Aprendizaje práctico en exteriores y estudio.',
    'Tips para trabajar con marcas.',
    'Técnicas de producción, iluminación y edición.',
    'Fotografías propias para potenciar tu portafolio.',
  ];
}
