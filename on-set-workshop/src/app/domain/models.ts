export type TierId = 'presale' | 'regular';

export interface TicketTier {
  id: TierId;
  label: string;
  /** Precio en pesos argentinos. */
  price: number;
  /** Lugares disponibles en este tramo. */
  seats: number;
  /** Fecha ISO con offset. Pasada esta fecha el tramo deja de estar disponible. */
  endsAt?: string;
}

export interface WorkshopDay {
  number: string;
  date: string;
  /** Horario de la jornada, por ejemplo '18:00 hs.'. */
  time: string;
  title: string;
  mode: string;
  /** Lugar de la jornada presencial. */
  place?: string;
  bullets: string[];
}

export interface PhotoRef {
  src: string;
  alt: string;
}

export interface BankAccount {
  holder: string;
  bank: string;
  alias: string;
  cvu: string;
  note?: string;
}

export interface WorkshopConfig {
  brand: { name: string; signature: string };
  hero: { badge: string; kicker: string; titleLead: string; titleAccent: string; subtitle: string };
  city: string;
  /** WhatsApp de consultas, solo dígitos con código de país. Vacío = sin botón. */
  whatsapp: string;
  totalSeats: number;
  /** Fecha a partir de la cual se vende (se usa como "ahora" al prerenderizar). */
  salesOpensAt: string;
  tiers: TicketTier[];
  days: WorkshopDay[];
  topics: string[];
  payment: {
    mercadoPagoUrl: string;
    bank: BankAccount;
    transferDiscount: number;
    receiptMaxMb: number;
    receiptTypes: string[];
    transferConfirmationHours: number;
  };
}

export type SectionId =
  | 'hero'
  | 'pitch'
  | 'gallery'
  | 'program'
  | 'how'
  | 'audience'
  | 'offer'
  | 'bonus'
  | 'testimonials'
  | 'instructor'
  | 'faq';

export interface SectionToggle {
  id: SectionId;
  enabled: boolean;
}

export type PaymentMethod = 'mercadopago' | 'transfer';

export interface BuyerData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: number;
  city: string;
  experience: string;
  camera: string;
  dietary: string;
  acceptTerms: boolean;
  acceptMarketing: boolean;
}

/** Datos mínimos que se capturan apenas el visitante completa el primer paso. */
export type Lead = Pick<BuyerData, 'firstName' | 'lastName' | 'email' | 'phone' | 'acceptMarketing'>;

export interface WithdrawalRequest {
  fullName: string;
  email: string;
  phone: string;
}

export interface Availability {
  soldSeats: number;
}

export interface RegistrationResult {
  registrationId: string;
  /** Monto que fijó el servidor (pesos). */
  amount?: number;
  /** Link de pago de Mercado Pago, si el backend lo informa. */
  paymentUrl?: string | null;
}
