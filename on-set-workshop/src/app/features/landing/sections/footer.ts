import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../../shared/brand';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand],
  template: `
    <footer class="section section--ink foot">
      <div class="container foot__grid">
        <app-brand />
        <nav aria-label="Información legal">
          <a routerLink="/terminos">Términos y condiciones</a>
          <a routerLink="/privacidad">Política de privacidad</a>
          <a routerLink="/arrepentimiento">Botón de arrepentimiento</a>
        </nav>
        <p class="micro">© 2026 ON SET by Antonella Garcez. Todos los derechos reservados.</p>
      </div>
    </footer>
  `,
  styles: `
    .foot { padding-block: 3rem; }
    .foot__grid { display: grid; gap: 1.5rem; }
    nav { display: flex; flex-wrap: wrap; gap: 0.6rem 1.5rem; }
    a { font-size: 0.9rem; }
    app-brand { --brand-size: 1.6rem; }
    .micro { margin: 0; }
  `,
})
export class Footer {}
