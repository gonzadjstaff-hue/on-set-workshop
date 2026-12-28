import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { createRegistrationSchema, type CreateRegistrationInput } from './registrations.schema.js';
import { RegistrationsService } from './registrations.service.js';

const idSchema = z.uuid();

@Controller('registrations')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@Body({ schema: createRegistrationSchema }) body: CreateRegistrationInput) {
    return this.registrations.create(body);
  }

  @Post(':id/resume')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  resume(@Param('id', { schema: idSchema }) id: string) {
    return this.registrations.resume(id);
  }
}
