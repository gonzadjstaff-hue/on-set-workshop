import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';

const idSchema = z.uuid();
const loginSchema = z.object({ password: z.string().min(1).max(200) });
const listSchema = z.object({
  status: z.enum(['pending_payment', 'receipt_submitted', 'paid', 'cancelled']).optional(),
});

@Controller('admin')
export class AdminController {
  constructor(
    private readonly auth: AdminAuthService,
    private readonly admin: AdminService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  login(@Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>) {
    return this.auth.login(body.password);
  }

  @Get('registrations')
  @UseGuards(AdminGuard)
  list(@Query({ schema: listSchema }) query: z.infer<typeof listSchema>) {
    return this.admin.list(query.status);
  }

  @Post('registrations/:id/confirm')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  confirm(@Param('id', { schema: idSchema }) id: string) {
    return this.admin.confirm(id);
  }

  @Post('registrations/:id/cancel')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  cancel(@Param('id', { schema: idSchema }) id: string) {
    return this.admin.cancel(id);
  }
}
