import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module.js';
import { MercadoPagoModule } from '../mercadopago/mercadopago.module.js';
import { RegistrationsController } from './registrations.controller.js';
import { RegistrationsService } from './registrations.service.js';

@Module({
  imports: [EventsModule, MercadoPagoModule],
  controllers: [RegistrationsController],
  providers: [RegistrationsService],
})
export class RegistrationsModule {}
