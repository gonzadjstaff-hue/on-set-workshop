import { Body, Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { createRegistrationSchema, type CreateRegistrationInput } from './registrations.schema.js';
import { RegistrationsService, type UploadedReceipt } from './registrations.service.js';

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const idSchema = z.uuid();

@Controller('registrations')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@Body({ schema: createRegistrationSchema }) body: CreateRegistrationInput) {
    return this.registrations.create(body);
  }

  @Post(':id/receipt')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_RECEIPT_BYTES, files: 1 } }))
  uploadReceipt(
    @Param('id', { schema: idSchema }) id: string,
    @UploadedFile() file: UploadedReceipt | undefined,
  ) {
    return this.registrations.attachReceipt(id, file);
  }
}
