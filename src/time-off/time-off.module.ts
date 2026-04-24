import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeOffController } from './time-off.controller.js';
import { TimeOffService } from './time-off.service.js';
import { EmployeeBalance } from './entities/employee-balance.entity.js';
import { TimeOffRequest } from './entities/time-off-request.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([EmployeeBalance, TimeOffRequest])],
  controllers: [TimeOffController],
  providers: [TimeOffService],
  exports: [TimeOffService, TypeOrmModule], 
})
export class TimeOffModule {}