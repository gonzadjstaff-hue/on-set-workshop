import { Controller, Get } from '@nestjs/common';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get('active')
  getActive() {
    return this.events.getActive();
  }
}
