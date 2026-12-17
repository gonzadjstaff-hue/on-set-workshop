import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-instructor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section section--cream">
      <div class="container inst">
        <div class="photo-ph inst__photo" role="img" aria-label="Foto de Antonella Garcez (placeholder)">Foto Antonella</div>
        <div>
          <span class="eyebrow">Quién da el workshop</span>
          <h2>Antonella Garcez</h2>
          <p class="lead">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore
            et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.
          </p>
          <blockquote class="inst__quote">
            “Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.”
          </blockquote>
        </div>
      </div>
    </section>
  `,
  styles: `
    .inst { display: grid; gap: 2rem; align-items: center; }
    .inst h2 { margin: 0.6rem 0 1rem; }
    .inst__photo { aspect-ratio: 4 / 5; max-width: 26rem; }
    .inst__quote { margin: 1.5rem 0 0; padding-left: 1.2rem; border-left: 4px solid var(--red); font-style: italic; font-weight: 500; }
    @media (min-width: 900px) { .inst { grid-template-columns: 0.8fr 1.2fr; gap: 4rem; } }
  `,
})
export class Instructor {}
