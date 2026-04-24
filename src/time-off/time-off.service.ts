import { 
  Injectable, 
  BadRequestException, 
  InternalServerErrorException, 
  Logger 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { EmployeeBalance } from './entities/employee-balance.entity';
import { TimeOffRequest, RequestStatus } from './entities/time-off-request.entity';

@Injectable()
export class TimeOffService {
  private readonly logger = new Logger(TimeOffService.name);

  constructor(
    @InjectRepository(EmployeeBalance)
    private balanceRepo: Repository<EmployeeBalance>,
    @InjectRepository(TimeOffRequest)
    private requestRepo: Repository<TimeOffRequest>,
    private dataSource: DataSource,
  ) {}

  async requestTimeOff(employeeId: string, locationId: string, requestedDays: number) {
    // 1. Create the request lifecycle record
    let timeOffRequest = this.requestRepo.create({
      employeeId,
      locationId,
      requestedDays,
      status: RequestStatus.PENDING,
    });
    timeOffRequest = await this.requestRepo.save(timeOffRequest);

    // 2. Defensive Programming: Pre-validate against local SQLite cache
    const localBalance = await this.balanceRepo.findOne({
      where: { employeeId, locationId },
    });

    if (!localBalance || localBalance.balanceDays < requestedDays) {
      timeOffRequest.status = RequestStatus.INSUFFICIENT_FUNDS;
      await this.requestRepo.save(timeOffRequest);
      
      throw new BadRequestException({
        message: 'Insufficient time-off balance or employee not found locally.',
        requestId: timeOffRequest.id
      });
    }

    // 3. Attempt Real-Time Sync with External HCM
    try {
      // Using native fetch (Node 18+) to simulate calling an external API
      const hcmResponse = await fetch('http://localhost:3000/mock-hcm/time-off', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, locationId, deductDays: requestedDays }),
      });

      const data = await hcmResponse.json();

      if (!hcmResponse.ok || data.status === 'error') {
        throw new Error(data.message || 'HCM rejected the request');
      }

      // 4. Success: Use a database transaction to safely update both records atomically
      await this.dataSource.transaction(async (manager) => {
        timeOffRequest.status = RequestStatus.HCM_SYNC_SUCCESS;
        localBalance.balanceDays -= requestedDays;
        
        await manager.save(TimeOffRequest, timeOffRequest);
        await manager.save(EmployeeBalance, localBalance);
      });

      return {
        message: 'Time-off request approved and synced.',
        request: timeOffRequest,
        newLocalBalance: localBalance.balanceDays,
      };

    } catch (error) {
      // 5. Failure: The external network call failed, or HCM rejected it
      this.logger.error(`HCM Sync failed for request ${timeOffRequest.id}: ${error.message}`);
      
      timeOffRequest.status = RequestStatus.HCM_SYNC_FAILED;
      await this.requestRepo.save(timeOffRequest);
      
      throw new InternalServerErrorException({
        message: `Time-off request failed to sync with HCM: ${error.message}`,
        requestId: timeOffRequest.id
      });
    }
  }

  async getLocalBalance(employeeId: string, locationId: string) {
    const balance = await this.balanceRepo.findOne({
      where: { employeeId, locationId },
    });

    if (!balance) {
      throw new BadRequestException('Balance record not found.');
    }
    
    return balance;
  }
}