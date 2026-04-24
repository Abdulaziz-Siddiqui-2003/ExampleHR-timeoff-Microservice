import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmployeeBalance } from '../time-off/entities/employee-balance.entity';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectRepository(EmployeeBalance)
    private balanceRepo: Repository<EmployeeBalance>,
  ) {}

  // In production, this might run EVERY_DAY_AT_MIDNIGHT. 
  // For this exercise, EVERY_HOUR is a logical placeholder.
  @Cron(CronExpression.EVERY_10_SECONDS)
  async handleBatchSync() {
    this.logger.log('Initiating scheduled batch sync with external HCM...');
    
    try {
      // 1. Fetch the corpus of balances from the Mock HCM
      const response = await fetch('http://localhost:3000/mock-hcm/balances/batch');
      if (!response.ok) throw new Error('Failed to reach HCM batch endpoint');
      
      const { data } = await response.json();
      
      // 2. Upsert the data into our local high-speed cache
      for (const record of data) {
        let localBalance = await this.balanceRepo.findOne({
          where: { employeeId: record.employeeId, locationId: record.locationId }
        });
        
        if (localBalance) {
          // Update existing record
          localBalance.balanceDays = record.balanceDays;
        } else {
          // Create new record
          localBalance = this.balanceRepo.create({
            employeeId: record.employeeId,
            locationId: record.locationId,
            balanceDays: record.balanceDays,
          });
        }
        
        await this.balanceRepo.save(localBalance);
      }
      
      this.logger.log(`Batch sync complete. Processed ${data.length} records.`);
    } catch (error) {
      this.logger.error(`Batch sync failed: ${(error as Error).message}`);
    }
  }
}