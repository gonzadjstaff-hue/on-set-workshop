import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminController } from './admin.controller.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [StorageModule, MailModule],
  controllers: [AdminController],
  providers: [AdminAuthService, AdminGuard, AdminService],
})
export class AdminModule {}
