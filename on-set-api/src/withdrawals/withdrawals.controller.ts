import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { createWithdrawalSchema, type CreateWithdrawalInput } from './withdrawals.schema.js';
import { WithdrawalsService } from './withdrawals.service.js';

@Controller('withdrawals')
export class WithdrawalsController {
  constructor(private readonly withdrawals: WithdrawalsService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@Body({ schema: createWithdrawalSchema }) body: CreateWithdrawalInput) {
    return this.withdrawals.create(body);
  }
}
