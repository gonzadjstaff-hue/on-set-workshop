import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { WORKSHOP } from '../core/workshop.config';

/** Botón flotante de consultas. No se muestra sin número configurado ni en el panel de administración. */
@Component({
  selector: 'app-whatsapp-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (number && !isAdmin()) {
      <a class="wa" [href]="href" target="_blank" rel="noopener" aria-label="Consultanos por WhatsApp">
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
          <path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Z" />
          <path fill="currentColor" d="M9 7.6c.3 0 .5 0 .7.4l.9 2.1c.1.2 0 .4-.1.6l-.6.7c.8 1.5 2 2.6 3.6 3.3l.7-.8c.2-.2.4-.2.6-.1l2 1c.2.1.3.3.3.5-.1 1.1-1.1 1.9-2.2 1.9-3.6-.2-7.4-3.9-7.5-7.1 0-1.3 1-2.5 1.6-2.5Z" />
        </svg>
      </a>
    }
  `,
  styles: `
    .wa { position: fixed; right: 1rem; bottom: calc(var(--bar-h) + 1rem); z-index: 30; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: #25d366; color: #fff; box-shadow: 0 6px 18px rgb(0 0 0 / 0.3); transition: transform 0.2s; }
    .wa:hover, .wa:focus-visible { transform: scale(1.08); }
  `,
})
export class WhatsappButton {
  private readonly router = inject(Router);

  protected readonly number = WORKSHOP.whatsapp.replace(/\D/g, '');
  protected readonly href = `https://wa.me/${this.number}?text=${encodeURIComponent('Hola! Tengo una consulta sobre el workshop ON SET.')}`;
  protected readonly isAdmin = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.startsWith('/admin')),
    ),
    { initialValue: false },
  );
}
