import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PHOTOS } from '../../../core/workshop.config';

@Component({
  selector: 'app-bonus',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="section bonus"
      [class.bonus--photo]="photo"
      [style.background-image]="photo ? 'url(' + photo.src + ')' : null"
      [attr.aria-label]="photo ? photo.alt : null"
    >
      <div class="container bonus__inner">
        <span class="badge">Beneficio extra</span>
        <h2>¡Y además, accedé a un video previo al workshop!</h2>
        <p class="lead">
          Una clase grabada sobre el manejo manual y el triángulo de exposición (ISO, apertura y velocidad de
          obturación), para que puedas aprender o repasar estos conceptos antes de las jornadas prácticas, a tu
          propio ritmo.
        </p>
      </div>
    </section>
  `,
  styles: `
    .bonus { position: relative; }
    .bonus__inner { position: relative; max-width: 52rem; }
    .bonus h2 { margin: 1rem 0; }
    .bonus--photo { background-size: cover; background-position: 35% center; color: var(--white); isolation: isolate; }
    .bonus--photo::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(90deg, rgb(23 23 23 / 0.88) 0%, rgb(23 23 23 / 0.7) 60%, rgb(23 23 23 / 0.45) 100%);
    }
    .bonus--photo .lead { color: var(--white); }
    @media (max-width: 700px) {
      .bonus--photo::before { background: rgb(23 23 23 / 0.78); }
    }
  `,
})
export class Bonus {
  protected readonly photo = PHOTOS.bonus;
}
