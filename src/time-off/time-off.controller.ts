import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { TimeOffService } from './time-off.service';

@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Post('request')
  async requestTimeOff(
    @Body() body: { employeeId: string; locationId: string; requestedDays: number },
  ) {
    return this.timeOffService.requestTimeOff(
      body.employeeId,
      body.locationId,
      body.requestedDays,
    );
  }

  @Get('balance/:employeeId/:locationId')
  async getBalance(
    @Param('employeeId') employeeId: string,
    @Param('locationId') locationId: string,
  ) {
    return this.timeOffService.getLocalBalance(employeeId, locationId);
  }
}