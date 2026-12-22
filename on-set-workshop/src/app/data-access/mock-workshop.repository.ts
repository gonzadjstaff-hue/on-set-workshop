import { Injectable } from '@angular/core';
import { Availability, BuyerData, Lead, PaymentMethod, RegistrationResult, WithdrawalRequest } from '../domain/models';
import { WorkshopRepository } from '../domain/workshop.repository';

const wait = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Implementación de desarrollo: no persiste nada, solo simula latencia. */
@Injectable()
export class MockWorkshopRepository extends WorkshopRepository {
  async getAvailability(): Promise<Availability> {
    await wait(100);
    return { soldSeats: 0 };
  }

  async saveLead(lead: Lead): Promise<void> {
    await wait(100);
    console.info('[mock] lead guardado', lead.email);
  }

  async createRegistration(buyer: BuyerData, method: PaymentMethod): Promise<RegistrationResult> {
    await wait();
    console.info('[mock] inscripción creada', buyer.email, method);
    return { registrationId: crypto.randomUUID() };
  }

  async uploadReceipt(registrationId: string, file: File): Promise<void> {
    await wait();
    console.info('[mock] comprobante recibido', registrationId, file.name);
  }

  async requestWithdrawal(request: WithdrawalRequest): Promise<{ code: string }> {
    await wait();
    console.info('[mock] arrepentimiento', request.email);
    return { code: 'ARR-MOCK00' };
  }
}
