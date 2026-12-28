import { Injectable } from '@angular/core';
import { Availability, BuyerData, Lead, RegistrationResult, RegistrationResumed, WithdrawalRequest } from '../domain/models';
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

  async createRegistration(buyer: BuyerData): Promise<RegistrationResult> {
    await wait();
    console.info('[mock] inscripción creada', buyer.email);
    return { registrationId: crypto.randomUUID() };
  }

  async resumeRegistration(id: string): Promise<RegistrationResumed> {
    await wait();
    console.info('[mock] pago retomado', id);
    return { amount: 0, priceChanged: false, paymentUrl: null };
  }

  async requestWithdrawal(request: WithdrawalRequest): Promise<{ code: string }> {
    await wait();
    console.info('[mock] arrepentimiento', request.email);
    return { code: 'ARR-MOCK00' };
  }
}
