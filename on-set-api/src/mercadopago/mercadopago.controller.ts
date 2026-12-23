import { Controller, HttpCode, Logger, Headers, Post, Query, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { Env } from '../config/env.js';
import { verifyMercadoPagoSignature } from './mercadopago.signature.js';
import { MercadoPagoService } from './mercadopago.service.js';

@Controller('webhooks')
@SkipThrottle()
export class MercadoPagoController {
  private readonly logger = new Logger(MercadoPagoController.name);

  constructor(
    private readonly mp: MercadoPagoService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Aviso de Mercado Pago. Responde 200 cuando lo procesó (o no le corresponde) y 500 si falló algo
   * transitorio, para que Mercado Pago reintente. La firma se verifica antes de hacer nada.
   */
  @Post('mercadopago')
  @HttpCode(200)
  async handle(
    @Query('data.id') dataId: string | undefined,
    @Query('type') type: string | undefined,
    @Headers('x-signature') signature: string | undefined,
    @Headers('x-request-id') requestId: string | undefined,
  ) {
    const secret = this.config.get('MERCADOPAGO_WEBHOOK_SECRET', { infer: true });
    const ok = verifyMercadoPagoSignature({
      secret,
      signatureHeader: signature,
      requestId,
      dataId,
    });
    // Sin la clave ni la firma: solo lo necesario para saber por qué se rechaza un aviso.
    this.logger.log(
      `Aviso recibido: type=${type ?? '-'} data.id=${dataId ?? '-'} firma=${signature ? 'presente' : 'ausente'} ` +
        `clave=${secret ? 'configurada' : 'vacía'} resultado=${ok ? 'aceptado' : 'rechazado'}`,
    );
    if (!ok) throw new UnauthorizedException('Firma inválida.');

    if (type !== 'payment' || !dataId) return { received: true };

    const outcome = await this.mp.settle(dataId);
    this.logger.log(`Pago ${dataId}: ${outcome}`);
    return { received: true, outcome };
  }
}
