import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-testimonials',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section section--cream">
      <div class="container">
        <div class="section__head">
          <span class="eyebrow">Testimonios</span>
          <h2>Lo que dicen quienes ya estuvieron.</h2>
        </div>
        <div class="grid">
          @for (t of items; track $index) {
            <figure class="card">
              <blockquote>{{ t.text }}</blockquote>
              <figcaption><strong>{{ t.name }}</strong></figcaption>
            </figure>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .grid { display: grid; gap: 1.25rem; }
    figure { margin: 0; }
    blockquote { margin: 0 0 1rem; font-size: 1.05rem; }
    @media (min-width: 900px) { .grid { grid-template-columns: repeat(3, 1fr); } }
  `,
})
export class Testimonials {
  protected readonly items = [
    { name: 'Nombre Apellido', text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.' },
    { name: 'Nombre Apellido', text: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.' },
    { name: 'Nombre Apellido', text: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.' },
  ];
}
