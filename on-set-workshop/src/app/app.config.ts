import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideClientHydration } from '@angular/platform-browser';
import { routes } from './app.routes';
import { WorkshopRepository } from './domain/workshop.repository';
import { HttpWorkshopRepository } from './data-access/http-workshop.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideClientHydration(),
    provideHttpClient(withFetch()),
    // Para trabajar sin backend, usar MockWorkshopRepository en lugar de HttpWorkshopRepository.
    { provide: WorkshopRepository, useClass: HttpWorkshopRepository },
  ],
};
