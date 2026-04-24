import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { TimeOffModule } from './time-off/time-off.module';
import { MockHcmModule } from './mock-hcm/mock-hcm.module';
import { SyncModule } from './sync/sync.module';
import { EmployeeBalance } from './time-off/entities/employee-balance.entity';
import { TimeOffRequest } from './time-off/entities/time-off-request.entity';

@Module({
  imports: [
    // 1. Initialize the SQLite Database
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'time-off.sqlite',
      entities: [EmployeeBalance, TimeOffRequest],
      synchronize: true, // Automatically creates database tables on startup
    }),
    // 2. Enable Cron Jobs
    ScheduleModule.forRoot(),
    TimeOffModule,
    MockHcmModule,
    SyncModule,
  ],
})
export class AppModule {}