export type RegistrationErrorCode =
  | 'SOLD_OUT'
  | 'ALREADY_REGISTERED'
  | 'PAYMENT_IN_PROGRESS'
  | 'RESERVATION_CLOSED'
  | 'TOO_MANY_REQUESTS'
  | 'INVALID'
  | 'UNKNOWN';

/** Error de negocio al reservar, independiente del transporte. */
export class RegistrationError extends Error {
  constructor(readonly code: RegistrationErrorCode) {
    super(code);
  }
}

export const REGISTRATION_ERROR_MESSAGES: Record<RegistrationErrorCode, string> = {
  SOLD_OUT: 'Los cupos se agotaron. Si querés, escribinos y te avisamos si se libera un lugar.',
  ALREADY_REGISTERED: 'Ya hay una reserva con este email. Si necesitás ayuda, escribinos.',
  PAYMENT_IN_PROGRESS: 'Ya tenemos un pago tuyo registrado o en proceso. Apenas se confirme te llega un mail. Ante cualquier duda, escribinos.',
  RESERVATION_CLOSED: 'Esta reserva ya no está disponible. Podés inscribirte de nuevo desde la página principal.',
  TOO_MANY_REQUESTS: 'Hiciste demasiados intentos seguidos. Esperá un minuto y probá de nuevo.',
  INVALID: 'Revisá los datos e intentá de nuevo.',
  UNKNOWN: 'Algo salió mal. Probá de nuevo en unos minutos.',
};
