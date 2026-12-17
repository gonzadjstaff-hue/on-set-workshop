import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-pitch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container pitch">
        <div>
          <span class="eyebrow">De qué se trata</span>
          <h2>Una producción de moda, de principio a fin.</h2>
        </div>
        <div>
          <p class="lead">
            Un workshop intensivo para aprender a crear una producción fotográfica completa, con herramientas
            técnicas, creativas, organizativas y comerciales. Practicás en producciones de moda y te llevás
            fotografías propias para potenciar tu porfolio.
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
    .pitch__list { display: grid; gap: 0.7rem; margin-top: 1.5rem; }
    .pitch__list li { padding-left: 1.6rem; position: relative; font-weight: 500; }
    .pitch__list li::before { content: ''; position: absolute; left: 0; top: 0.6em; width: 0.7rem; height: 0.7rem; background: var(--red); }
    @media (min-width: 900px) { .pitch { grid-template-columns: 1fr 1.1fr; gap: 4rem; } }
  `,
})
export class Pitch {
  protected readonly benefits = [
    'Aprendizaje práctico en exteriores y en estudio',
    'Autonomía para organizar tus propias producciones',
    'Herramientas para trabajar con marcas',
    'Fotografías propias para potenciar tu porfolio',
    'Herramientas técnicas, creativas y comerciales para profesionalizar tu trabajo',
  ];
}
