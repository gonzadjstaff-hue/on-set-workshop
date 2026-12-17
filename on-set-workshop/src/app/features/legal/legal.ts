import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Brand } from '../../shared/brand';

const PAGES: Record<string, { title: string; intro: string }> = {
  terms: {
    title: 'Términos y condiciones',
    intro:
      'Borrador pendiente. Debe incluir: uso personal e intransferible del contenido, prohibición de divulgación y reventa de materiales (con excepción de fragmentos breves), cambios y cancelaciones, y derecho de uso de imagen.',
  },
  privacy: {
    title: 'Política de privacidad',
    intro:
      'Borrador pendiente. Debe incluir: qué datos se recogen y para qué, consentimiento para comunicaciones, baja de la lista, terceros que acceden a los datos y derechos del titular.',
  },
  withdrawal: {
    title: 'Botón de arrepentimiento',
    intro:
      'Borrador pendiente. Acá va el formulario y el procedimiento para ejercer el derecho de arrepentimiento de compras a distancia, con los plazos que fija la ley.',
  },
};

@Component({
  selector: 'app-legal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand],
  template: `
    <div class="section section--cream">
      <div class="container legal">
        <a routerLink="/"><app-brand /></a>
        <h1>{{ page.title }}</h1>
        <p class="lead"><strong>{{ page.intro }}</strong></p>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et
          dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip
          ex ea commodo consequat.
        </p>
        <p>
          Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
          Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est
          laborum.
        </p>
        <a class="btn btn--ghost" routerLink="/">Volver al inicio</a>
      </div>
    </div>
  `,
  styles: `
    .legal { max-width: 46rem; display: flex; flex-direction: column; align-items: flex-start; gap: 1.2rem; }
    h1 { font-size: clamp(2rem, 6vw, 3.4rem); margin-top: 1.5rem; }
    .legal p { margin: 0; }
  `,
})
export class Legal {
  protected readonly page = PAGES[inject(ActivatedRoute).snapshot.data['page']] ?? PAGES['terms'];
}
