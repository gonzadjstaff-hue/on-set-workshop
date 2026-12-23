import { Availability, BuyerData, Lead, RegistrationResult, WithdrawalRequest } from './models';

/**
 * Contrato de acceso a datos. Los componentes dependen de esta clase abstracta,
 * no de la implementación (mock hoy, API HTTP + PostgreSQL mañana).
 */
export abstract class WorkshopRepository {
  abstract getAvailability(): Promise<Availability>;
  /** Captura temprana: se guarda apenas se completan los datos, aunque no pague. */
  abstract saveLead(lead: Lead): Promise<void>;
  abstract createRegistration(buyer: BuyerData): Promise<RegistrationResult>;
  /** Botón de arrepentimiento: devuelve el código único de la solicitud. */
  abstract requestWithdrawal(request: WithdrawalRequest): Promise<{ code: string }>;
}
