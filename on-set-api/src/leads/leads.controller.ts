import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { createLeadSchema, type CreateLeadInput } from './leads.schema.js';
import { LeadsService } from './leads.service.js';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async capture(@Body({ schema: createLeadSchema }) body: CreateLeadInput): Promise<void> {
    await this.leads.capture(body);
  }
}
