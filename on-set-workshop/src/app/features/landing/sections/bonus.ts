import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PHOTOS } from '../../../core/workshop.config';

@Component({
  selector: 'app-bonus',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container bonus" [class.bonus--text-only]="!photo">
        @if (photo) {
          <img class="bonus__media" [src]="photo.src" [alt]="photo.alt" loading="lazy" />
        }
        <div>
          <span class="badge">Beneficio extra</span>
          <h2>¡Y además, accedé a un video previo al workshop!</h2>
          <p class="lead">
            Una clase grabada sobre el manejo manual y el triángulo de exposición (ISO, apertura y velocidad de
            obturación), para que puedas aprender o repasar estos conceptos antes de las jornadas prácticas, a tu
            propio ritmo.
          </p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .bonus { display: grid; gap: 2rem; align-items: center; }
    .bonus h2 { margin: 1rem 0; }
    .bonus__media { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
    .bonus--text-only { max-width: 52rem; }
    @media (min-width: 900px) { .bonus:not(.bonus--text-only) { grid-template-columns: 1fr 1fr; gap: 4rem; } }
  `,
})
export class Bonus {
  protected readonly photo = PHOTOS.bonus;
}
