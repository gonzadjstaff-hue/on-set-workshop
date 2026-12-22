import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LANDING_SECTIONS } from '../../core/workshop.config';
import { Hero } from './sections/hero';
import { Pitch } from './sections/pitch';
import { Gallery } from './sections/gallery';
import { Program } from './sections/program';
import { Offer } from './sections/offer';
import { How } from './sections/how';
import { Audience } from './sections/audience';
import { Bonus } from './sections/bonus';
import { Testimonials } from './sections/testimonials';
import { Instructor } from './sections/instructor';
import { Faq } from './sections/faq';
import { Footer } from './sections/footer';
import { StickyBar } from './sections/sticky-bar';

/** Arma la página a partir de LANDING_SECTIONS: orden y visibilidad se configuran, no se programan. */
@Component({
  selector: 'app-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero, Pitch, Gallery, Program, Offer, How, Audience, Bonus, Testimonials, Instructor, Faq, Footer, StickyBar],
  template: `
    <main>
      @for (s of sections; track s.id) {
        @switch (s.id) {
          @case ('hero') { <app-hero /> }
          @case ('pitch') { <app-pitch /> }
          @case ('gallery') { <app-gallery /> }
          @case ('program') { <app-program /> }
          @case ('offer') { <app-offer /> }
          @case ('how') { <app-how /> }
          @case ('audience') { <app-audience /> }
          @case ('bonus') { <app-bonus /> }
          @case ('testimonials') { <app-testimonials /> }
          @case ('instructor') { <app-instructor /> }
          @case ('faq') { <app-faq /> }
        }
      }
    </main>
    <app-footer />
    <app-sticky-bar />
  `,
})
export class Landing {
  protected readonly sections = LANDING_SECTIONS.filter((s) => s.enabled);
}
