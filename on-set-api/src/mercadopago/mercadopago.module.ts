import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { MercadoPagoController } from './mercadopago.controller.js';
import { MercadoPagoService } from './mercadopago.service.js';

@Module({
  imports: [MailModule],
  controllers: [MercadoPagoController],
  providers: [MercadoPagoService],
  exports: [MercadoPagoService],
})
export class MercadoPagoModule {}
