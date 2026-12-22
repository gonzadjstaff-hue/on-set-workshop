import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RegistrationError, type RegistrationErrorCode } from '../domain/errors';
import { Availability, BuyerData, Lead, PaymentMethod, RegistrationResult, WithdrawalRequest } from '../domain/models';
import { WorkshopRepository } from '../domain/workshop.repository';

/** URL base de la API. En producción se sobreescribe con el dominio real del backend. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  factory: () => 'https://on-set-workshop.onrender.com/api',
});

const KNOWN_CODES: RegistrationErrorCode[] = ['SOLD_OUT', 'ALREADY_REGISTERED', 'NOT_PENDING'];

@Injectable()
export class HttpWorkshopRepository extends WorkshopRepository {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  async getAvailability(): Promise<Availability> {
    const event = await firstValueFrom(this.http.get<{ soldSeats: number }>(`${this.base}/events/active`));
    return { soldSeats: event.soldSeats };
  }

  async saveLead(lead: Lead): Promise<void> {
    await firstValueFrom(this.http.post<void>(`${this.base}/leads`, lead));
  }

  async createRegistration(buyer: BuyerData, method: PaymentMethod): Promise<RegistrationResult> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ registrationId: string; amount: number; paymentUrl: string | null }>(
          `${this.base}/registrations`,
          {
            firstName: buyer.firstName,
            lastName: buyer.lastName,
            email: buyer.email,
            phone: buyer.phone,
            age: buyer.age,
            city: buyer.city,
            experience: buyer.experience,
            camera: buyer.camera,
            dietary: buyer.dietary,
            acceptTerms: buyer.acceptTerms,
            acceptMarketing: buyer.acceptMarketing,
            method,
          },
        ),
      );
      return { registrationId: res.registrationId, amount: res.amount, paymentUrl: res.paymentUrl };
    } catch (error) {
      throw this.toDomainError(error);
    }
  }

  async uploadReceipt(registrationId: string, file: File): Promise<void> {
    const form = new FormData();
    form.append('file', file);
    try {
      await firstValueFrom(this.http.post(`${this.base}/registrations/${registrationId}/receipt`, form));
    } catch (error) {
      throw this.toDomainError(error);
    }
  }

  async requestWithdrawal(request: WithdrawalRequest): Promise<{ code: string }> {
    return firstValueFrom(this.http.post<{ code: string }>(`${this.base}/withdrawals`, request));
  }

  private toDomainError(error: unknown): RegistrationError {
    if (error instanceof HttpErrorResponse) {
      const code = error.error?.code as RegistrationErrorCode | undefined;
      if (code && KNOWN_CODES.includes(code)) return new RegistrationError(code);
      if (error.status === 429) return new RegistrationError('TOO_MANY_REQUESTS');
      if (error.status === 400) return new RegistrationError('INVALID');
    }
    return new RegistrationError('UNKNOWN');
  }
}
