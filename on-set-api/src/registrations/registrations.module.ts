import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module.js';
import { MailModule } from '../mail/mail.module.js';
import { MercadoPagoModule } from '../mercadopago/mercadopago.module.js';
import { PaymentReminderService } from './payment-reminder.service.js';
import { RegistrationsController } from './registrations.controller.js';
import { RegistrationsService } from './registrations.service.js';

@Module({
  imports: [EventsModule, MailModule, MercadoPagoModule],
  controllers: [RegistrationsController],
  providers: [PaymentReminderService, RegistrationsService],
})
export class RegistrationsModule {}
