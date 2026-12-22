import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { PHOTOS } from '../../../core/workshop.config';
import { Reveal } from '../../../shared/reveal';

/** Tira de fotos a todo el ancho: en el celular se desliza de costado, en la compu se ve completa con parallax. */
@Component({
  selector: 'app-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal],
  template: `
    @if (photos.length) {
      <section class="gal section--ink" aria-label="Fotografías de ejemplo">
        <div class="container gal__head" appReveal>
          <span class="eyebrow">Así se ve el resultado</span>
          <h2>Producciones reales. Fotos que vendan.</h2>
        </div>
        <div class="gal__strip">
          @for (p of photos; track p.src) {
            <figure class="gal__item">
              <img [src]="p.src" [alt]="p.alt" loading="lazy" />
            </figure>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .gal { padding-block: clamp(3.5rem, 8vw, 6rem) 0; overflow: hidden; }
    .gal__head { margin-bottom: 2rem; }
    .gal__head h2 { margin-top: 0.6rem; max-width: 30rem; }
    .gal__strip {
      display: flex; gap: 0.5rem; overflow-x: auto; scroll-snap-type: x mandatory;
      padding-inline: 1rem; scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .gal__strip::-webkit-scrollbar { display: none; }
    .gal__item {
      position: relative; margin: 0; flex: 0 0 78vw; aspect-ratio: 3 / 4; overflow: hidden;
      scroll-snap-align: center; border-radius: 2px; background: #222;
    }
    .gal__item img {
      position: absolute; left: 0; top: -8%; width: 100%; height: 116%; object-fit: cover;
      transform: translate3d(0, var(--py, 0px), 0); will-change: transform;
    }
    @media (min-width: 900px) {
      .gal__strip { overflow: visible; padding-inline: 0; gap: 0; scroll-snap-type: none; }
      .gal__item { flex: 1 1 0; aspect-ratio: 3 / 4.6; border-radius: 0; }
    }
  `,
})
export class Gallery {
  protected readonly photos = PHOTOS.gallery;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const items = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.gal__item'));
      let queued = false;
      const update = () => {
        queued = false;
        const vh = window.innerHeight;
        for (const el of items) {
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) continue;
          // -1 (entrando por abajo) a 1 (saliendo por arriba); la foto se mueve más lento que el scroll.
          const t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
          el.style.setProperty('--py', `${(-t * r.height * 0.07).toFixed(1)}px`);
        }
      };
      const onScroll = () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(update);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      update();
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      });
    });
  }
}
