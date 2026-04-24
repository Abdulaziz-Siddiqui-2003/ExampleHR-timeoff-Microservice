import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SyncService } from './sync.service';
import { EmployeeBalance } from '../time-off/entities/employee-balance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EmployeeBalance])],
  providers: [SyncService],
})
export class SyncModule {}