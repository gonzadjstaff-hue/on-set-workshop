import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-bonus',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container bonus">
        <div class="photo-ph bonus__media" role="img" aria-label="Video previo (placeholder)">Video previo</div>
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
    .bonus__media { aspect-ratio: 16 / 9; }
    @media (min-width: 900px) { .bonus { grid-template-columns: 1fr 1fr; gap: 4rem; } }
  `,
})
export class Bonus {}
