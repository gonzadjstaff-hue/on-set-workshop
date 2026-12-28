import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'ON SET · Workshop presencial de fotografía',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'terminos',
    title: 'Términos y condiciones · ON SET',
    data: { page: 'terms' },
    loadComponent: () => import('./features/legal/legal').then((m) => m.Legal),
  },
  {
    path: 'privacidad',
    title: 'Política de privacidad · ON SET',
    data: { page: 'privacy' },
    loadComponent: () => import('./features/legal/legal').then((m) => m.Legal),
  },
  {
    path: 'arrepentimiento',
    title: 'Botón de arrepentimiento · ON SET',
    data: { page: 'withdrawal' },
    loadComponent: () => import('./features/legal/legal').then((m) => m.Legal),
  },
  {
    path: 'pago',
    title: 'Tu pago · ON SET',
    loadComponent: () => import('./features/payment-result/payment-result').then((m) => m.PaymentResult),
  },
  {
    path: 'retomar',
    title: 'Completá tu pago · ON SET',
    loadComponent: () => import('./features/resume-payment/resume-payment').then((m) => m.ResumePayment),
  },
  {
    path: 'admin',
    title: 'Panel · ON SET',
    loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
