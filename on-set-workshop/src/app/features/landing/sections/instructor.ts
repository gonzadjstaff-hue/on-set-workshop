import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PHOTOS } from '../../../core/workshop.config';

@Component({
  selector: 'app-instructor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal],
  template: `
    <section class="section section--cream">
      <div class="container inst" appReveal>
        <span class="eyebrow inst__eyebrow">¿Quién da el workshop?</span>
        @if (photo) {
          <img class="inst__photo" [src]="photo.src" [alt]="photo.alt" loading="lazy" width="1200" height="1800" />
        } @else {
          <div class="photo-ph inst__photo" role="img" aria-label="Foto de Antonella Garcez (placeholder)">Foto Antonella</div>
        }
        <div class="inst__text">
          <h2>Soy Antonella Garcez.</h2>
          <p class="lead">
            Hace ocho años que me desarrollo profesionalmente en el mundo de la fotografía, especializándome en la
            creación de contenido para marcas y combinando una mirada editorial con un enfoque comercial. Mi
            experiencia también abarca la producción, el marketing, las redes sociales y la coordinación de equipos
            creativos.
          </p>
          <p>
            Este recorrido me permitió trabajar con marcas como Footy, Magic Store (Disney oficial Arg) y empresas
            internacionales como Buquebus, así como con personalidades como Luciana Salazar, Flavio Mendoza,
            Verónica de la Canal y Nicolás Cabré. Mis fotografías fueron publicadas en distintas oportunidades en
            revista CARAS y mi trabajo como directora fue destacado en Infobae.
          </p>
          <p>
            Desde hace años comparto un intercambio constante de ideas con una hermosa comunidad de fotógrafos en
            redes sociales. Después de tantos pedidos para que realizara un workshop, decidí dar un paso más y crear
            ON SET.
          </p>
          <p>
            <strong>
              Me hubiera encantado asistir a un workshop en el que pudiera utilizar libremente las fotografías que
              realizara para potenciar mi porfolio, promocionarme y conseguir nuevos clientes. Por eso decidí crear
              esa experiencia.
            </strong>
          </p>
          <p>
            Quiero compartir con vos no solo conocimientos técnicos, sino también aquellas herramientas que fui
            descubriendo con la experiencia y de las que poco se habla: cómo producir tus propias campañas, atraer
            clientes y aprender a vender tu trabajo.
          </p>
          <blockquote class="inst__quote">
            Porque aprender a sacar buenas fotografías es tan importante como aprender a venderlas.
          </blockquote>
          <p>
            Mi objetivo es que salgas de ON SET con nuevas herramientas, fotos de las que te sientas orgulloso y,
            sobre todo, con ganas de comerte el mundo.
          </p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .inst { display: grid; gap: 2rem; align-items: start; }
    .inst h2 { margin: 0 0 1rem; }
    .inst__eyebrow { grid-column: 1 / -1; margin-bottom: -0.8rem; }
    .inst__text { display: grid; gap: 1rem; }
    .inst__text p { margin: 0; }
    .inst__photo { width: 100%; height: auto; aspect-ratio: 2 / 3; max-width: 26rem; object-fit: contain; border-radius: var(--radius); }
    .inst__quote { margin: 0.5rem 0; padding-left: 1.2rem; border-left: 4px solid var(--red); font-style: italic; font-weight: 500; }
    @media (min-width: 900px) { .inst { grid-template-columns: 0.8fr 1.2fr; column-gap: 4rem; } .inst__photo { position: sticky; top: 2rem; } }
  `,
})
export class Instructor {
  protected readonly photo = PHOTOS.instructor;
}
