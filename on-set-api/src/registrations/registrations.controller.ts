import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { createRegistrationSchema, type CreateRegistrationInput } from './registrations.schema.js';
import { RegistrationsService } from './registrations.service.js';

@Controller('registrations')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@Body({ schema: createRegistrationSchema }) body: CreateRegistrationInput) {
    return this.registrations.create(body);
  }
}
