import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { drizzle } from 'drizzle-orm/node-postgres';
import { validateEnv, type Env } from './config/env.js';
import { AdminModule } from './admin/admin.module.js';
import { EventsModule } from './events/events.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { MercadoPagoModule } from './mercadopago/mercadopago.module.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { WithdrawalsModule } from './withdrawals/withdrawals.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        drizzle,
        connection: config.get('DATABASE_URL', { infer: true }),
        casing: 'snake_case' as const,
      }),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      // Las pruebas disparan decenas de pedidos seguidos desde una misma IP.
      skipIf: () => process.env['NODE_ENV'] === 'test',
    }),
    AdminModule,
    EventsModule,
    LeadsModule,
    MercadoPagoModule,
    RegistrationsModule,
    WithdrawalsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
