import { PhotoRef, SectionToggle, WorkshopConfig } from '../domain/models';

/**
 * Única fuente de verdad del contenido variable: fechas, precios, cupos y pagos.
 * Para cambiar la preventa o el cupo se edita acá, sin tocar componentes.
 */
export const WORKSHOP: WorkshopConfig = {
  brand: { name: 'ON SET', signature: 'by Antonella Garcez' },
  hero: {
    badge: 'Marzo 2027 · Cupos limitados',
    kicker: 'Workshop presencial de fotografía',
    titleLead: 'Creá fotos',
    titleAccent: 'que vendan.',
    subtitle: 'Aprendé a trabajar con marcas y potenciá tu porfolio.',
  },
  city: 'CABA',
  // WhatsApp de consultas: código de país y de área, sin "+" ni espacios (ej. 5491123456789). Vacío = sin botón.
  whatsapp: '5491161462330',
  totalSeats: 12,
  salesOpensAt: '2026-12-21T00:00:00-03:00',
  tiers: [
    { id: 'presale', label: 'Preventa', price: 280000, seats: 5, endsAt: '2026-12-31T18:00:00-03:00' },
    { id: 'regular', label: 'Precio regular', price: 380000, seats: 7 },
  ],
  days: [
    {
      number: '01',
      date: 'Viernes 12 de marzo',
      time: '18:00 hs.',
      title: 'Zoom introductorio',
      mode: 'Virtual',
      bullets: [
        'Presentación y dudas técnicas',
        'Introducción a la luz natural',
        'Referencias, logística y tips',
      ],
    },
    {
      number: '02',
      date: 'Sábado 13 de marzo',
      time: '16:00 a 19:00 hs.',
      title: 'Producción en exteriores',
      mode: 'Presencial',
      place: 'Palermo, CABA',
      bullets: [
        'Producción de moda con luz natural',
        'Condiciones climáticas y modificadores',
        'Dirección de modelos',
        'Práctica supervisada',
      ],
    },
    {
      number: '03',
      date: 'Domingo 14 de marzo',
      time: '11:00 a 17:00 hs.',
      title: 'Producción en estudio',
      mode: 'Presencial',
      place: 'Estudio Fan, CABA',
      bullets: [
        'Planificación de campañas, estilismo y maquillaje',
        'Iluminación con flashes y modificadores',
        'Práctica con modelo, edición en vivo y exportación',
        'Marketing, redes, venta y trabajo independiente',
        'Coffee break con refrigerio',
      ],
    },
  ],
  topics: [
    'Concepto y moodboard',
    'Marketing para fotógrafos y captación de clientes',
    'Recursos para una producción fotográfica',
    'Elección de modificadores de luz',
    'Dirección, intensidad y temperatura de la luz',
    'Producciones en estudio y exterior',
    'Dirección de modelos',
    'Edición en Lightroom: ajustes, color y exportación',
    'Tips para trabajar con marcas',
  ],
  payment: {
    // Pendiente: pegar acá el link de pago de Mercado Pago.
    mercadoPagoUrl: '',
    // Pendiente: datos bancarios reales (cuenta de Mercado Pago).
    bank: {
      holder: 'Maria Antonella Garcez',
      bank: 'Mercado Pago',
      alias: 'antonellagarcezph',
      cvu: '0000003100050963781900',
    },
    // Descuento por transferencia (0.1 = 10%). El que cobra es el de la API: events/pricing.ts.
    transferDiscount: 0.1,
    receiptMaxMb: 5,
    receiptTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    transferConfirmationHours: 48,
  },
};

/**
 * Fotografías de la página. Se completan con rutas de `public/` (por ejemplo '/images/hero-1.jpg').
 * Mientras estén vacías, las secciones se muestran sin imagen (no hay recuadros de relleno).
 */
export const PHOTOS: { hero: PhotoRef[]; gallery: PhotoRef[]; instructor: PhotoRef | null; bonus: PhotoRef | null } = {
  hero: [
    { src: '/images/ejemplo-1.jpg', alt: 'Fotografía de producto: una cartera sostenida en primer plano con una modelo enmarcada en el asa' },
    { src: '/images/ejemplo-2.jpg', alt: 'Fotografía de moda en estudio: modelo con pantalón de rayas y una bolsa de jean en movimiento' },
    { src: '/images/ejemplo-4.jpg', alt: 'Retrato deportivo con luz dramática junto a unas anillas de gimnasia' },
  ],
  gallery: [
    { src: '/images/ejemplo-3.jpg', alt: 'Fotografía de moda: modelo con ropa celeste en un fondo claro' },
    { src: '/images/ejemplo-1.jpg', alt: 'Fotografía de producto: una cartera sostenida en primer plano con una modelo enmarcada en el asa' },
    { src: '/images/ejemplo-5.jpg', alt: 'Retrato deportivo con polvo de magnesio flotando en el aire' },
    { src: '/images/ejemplo-2.jpg', alt: 'Fotografía de moda en estudio: modelo con pantalón de rayas y una bolsa de jean en movimiento' },
    { src: '/images/ejemplo-4.jpg', alt: 'Retrato deportivo con luz dramática junto a unas anillas de gimnasia' },
  ],
  instructor: { src: '/images/antonella.jpg', alt: 'Antonella Garcez sonriendo con su cámara en la mano' },
  bonus: { src: '/images/camara-sony.jpg', alt: 'Cámara Sony Alpha 7 con lente sobre un pilar de cemento, con plantas desenfocadas de fondo' },
};

/** Orden y visibilidad de las secciones de la landing. Apagar una es cambiar `enabled`. */
export const LANDING_SECTIONS: SectionToggle[] = [
  { id: 'hero', enabled: true },
  { id: 'pitch', enabled: true },
  { id: 'gallery', enabled: true },
  { id: 'program', enabled: true },
  { id: 'offer', enabled: true },
  { id: 'how', enabled: true },
  { id: 'audience', enabled: true },
  { id: 'bonus', enabled: true },
  { id: 'testimonials', enabled: false },
  { id: 'instructor', enabled: true },
  { id: 'faq', enabled: true },
];
