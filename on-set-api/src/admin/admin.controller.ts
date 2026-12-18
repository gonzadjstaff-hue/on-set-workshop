import { Body, Controller, Get, HttpCode, Param, Post, Query, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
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

  @Get('registrations/:id/receipt')
  @UseGuards(AdminGuard)
  async receipt(@Param('id', { schema: idSchema }) id: string, @Res() res: Response) {
    const file = await this.admin.receipt(id);
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', 'inline');
    // El archivo es contenido subido por un tercero: que el navegador nunca lo interprete como página.
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(file.buffer);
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
