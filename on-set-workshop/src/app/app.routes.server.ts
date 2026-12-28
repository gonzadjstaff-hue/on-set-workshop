import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // El panel es privado y usa sessionStorage: solo se renderiza en el navegador.
  { path: 'admin', renderMode: RenderMode.Client },
  // El resultado del pago depende de la dirección con que se abre (?estado=...): solo en el navegador.
  { path: 'pago', renderMode: RenderMode.Client },
  // Depende de la reserva que viene en el enlace del mail.
  { path: 'retomar', renderMode: RenderMode.Client },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
