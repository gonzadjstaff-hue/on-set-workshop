export type RegistrationErrorCode =
  | 'SOLD_OUT'
  | 'ALREADY_REGISTERED'
  | 'NOT_PENDING'
  | 'TOO_MANY_REQUESTS'
  | 'INVALID'
  | 'UNKNOWN';

/** Error de negocio al reservar o subir un comprobante, independiente del transporte. */
export class RegistrationError extends Error {
  constructor(readonly code: RegistrationErrorCode) {
    super(code);
  }
}

export const REGISTRATION_ERROR_MESSAGES: Record<RegistrationErrorCode, string> = {
  SOLD_OUT: 'Los cupos se agotaron. Si querés, escribinos y te avisamos si se libera un lugar.',
  ALREADY_REGISTERED: 'Ya hay una reserva con este email. Si necesitás ayuda, escribinos.',
  NOT_PENDING: 'Esta reserva ya no admite comprobantes.',
  TOO_MANY_REQUESTS: 'Hiciste demasiados intentos seguidos. Esperá un minuto y probá de nuevo.',
  INVALID: 'Revisá los datos o el archivo e intentá de nuevo.',
  UNKNOWN: 'Algo salió mal. Probá de nuevo en unos minutos.',
};
