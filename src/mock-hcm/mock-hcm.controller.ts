import { Controller, Post, Get, Body } from '@nestjs/common';
import { MockHcmService } from './mock-hcm.service';

@Controller('mock-hcm')
export class MockHcmController {
  constructor(private readonly mockHcmService: MockHcmService) {}

  @Post('time-off')
  deductTimeOff(
    @Body() body: { employeeId: string; locationId: string; deductDays: number },
  ) {
    return this.mockHcmService.deductTimeOff(
      body.employeeId,
      body.locationId,
      body.deductDays,
    );
  }

  @Get('balances/batch')
  getBatchBalances() {
    return this.mockHcmService.getBatchBalances();
  }
}