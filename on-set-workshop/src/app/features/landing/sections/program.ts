import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';
import { CtaButton } from '../../../shared/cta-button';

@Component({
  selector: 'app-program',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal, CtaButton],
  template: `
    <section class="section section--cream" id="programa">
      <div class="container" appReveal>
        <div class="section__head">
          <span class="eyebrow">El programa</span>
          <h2>Una clase virtual y dos producciones presenciales.</h2>
        </div>
        <div class="days">
          @for (d of w.days; track d.number) {
            <article class="card day">
              <span class="day__num">{{ d.number }}</span>
              <span class="eyebrow">{{ d.date }} · {{ d.mode }}</span>
              <p class="day__time">{{ d.time }}</p>
              <h3>{{ d.title }}</h3>
              @if (d.place) { <p class="day__place">{{ d.place }}</p> }
              <ul class="day__list">
                @for (b of d.bullets; track b) {
                  <li>{{ b }}</li>
                }
              </ul>
            </article>
          }
        </div>
        <h3 class="topics__title">Qué vas a ver</h3>
        <ul class="topics">
          @for (t of w.topics; track t) {
            <li>{{ t }}</li>
          }
        </ul>
        <div class="cta-row"><app-cta label="Reservar mi lugar" /></div>
      </div>
    </section>
  `,
  styles: `
    .days { display: grid; gap: 1.25rem; }
    .day { display: flex; flex-direction: column; gap: 0.7rem; }
    .day__num { font-family: var(--font-display); font-size: 3.2rem; line-height: 1; color: var(--red); }
    .day__time { margin: 0; font-weight: 700; }
    .day__place { margin: 0; font-weight: 700; color: var(--red); }
    .day__list { display: grid; gap: 0.5rem; margin-top: 0.4rem; }
    .day__list li { padding-left: 1rem; position: relative; font-size: 0.97rem; }
    .day__list li::before { content: '—'; position: absolute; left: 0; color: var(--red); }
    .topics__title { margin: 3rem 0 1rem; }
    .topics { display: flex; flex-wrap: wrap; gap: 0.6rem; }
    .topics li { padding: 0.45rem 0.9rem; border: 2px solid var(--ink); border-radius: 999px; font-size: 0.9rem; font-weight: 500; }
    @media (min-width: 900px) { .days { grid-template-columns: repeat(3, 1fr); } }
  `,
})
export class Program {
  protected readonly w = WORKSHOP;
}
