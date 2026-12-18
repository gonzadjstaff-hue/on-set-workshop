import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module.js';
import { LeadsController } from './leads.controller.js';
import { LeadsService } from './leads.service.js';

@Module({
  imports: [EventsModule],
  controllers: [LeadsController],
  providers: [LeadsService],
})
export class LeadsModule {}
