import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { TimeOffService } from './time-off.service';
import { EmployeeBalance } from './entities/employee-balance.entity';
import { TimeOffRequest, RequestStatus } from './entities/time-off-request.entity';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

// Mock the global fetch API to simulate the HCM network calls
global.fetch = jest.fn();

describe('TimeOffService', () => {
  let service: TimeOffService;
  let dataSource: DataSource;

  beforeEach(async () => {
    // 1. Boot up a fresh, strictly in-memory SQLite database for every test
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:', // Ephemeral DB
          entities: [EmployeeBalance, TimeOffRequest],
          synchronize: true, // Auto-create tables
        }),
        TypeOrmModule.forFeature([EmployeeBalance, TimeOffRequest]),
      ],
      providers: [TimeOffService],
    }).compile();

    service = module.get<TimeOffService>(TimeOffService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed the database with our test employee
    const balanceRepo = dataSource.getRepository(EmployeeBalance);
    await balanceRepo.save({
      employeeId: 'emp-123',
      locationId: 'loc-ny',
      balanceDays: 10,
    });
  });

  afterEach(async () => {
    // Clean up connections after each run
    await dataSource.destroy();
    jest.clearAllMocks();
  });

  it('should successfully process and sync a valid time-off request', async () => {
    // Arrange: Mock the external HCM returning a success response
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'success', newBalance: 8, transactionId: 'txn-1' }),
    });

    // Act
    const result = await service.requestTimeOff('emp-123', 'loc-ny', 2);

    // Assert: Return values
    expect(result.message).toBe('Time-off request approved and synced.');
    expect(result.newLocalBalance).toBe(8);
    expect(result.request.status).toBe(RequestStatus.HCM_SYNC_SUCCESS);

    // Assert: Database state
    const balance = await service.getLocalBalance('emp-123', 'loc-ny');
    expect(balance.balanceDays).toBe(8); // Local cache correctly subtracted
  });

  it('should reject immediately if the local cache shows insufficient funds', async () => {
    // Act & Assert
    await expect(service.requestTimeOff('emp-123', 'loc-ny', 20)).rejects.toThrow(
      BadRequestException,
    );

    // Verify the HCM was NEVER called (Defensive Programming working)
    expect(global.fetch).not.toHaveBeenCalled();

    // Verify the request was logged as rejected
    const requestRepo = dataSource.getRepository(TimeOffRequest);
    const requests = await requestRepo.find();
    expect(requests[0].status).toBe(RequestStatus.INSUFFICIENT_FUNDS);
  });

  it('should rollback local changes if the external HCM sync fails', async () => {
    // Arrange: Mock the external HCM throwing an error (e.g., 500 or timeout)
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      json: async () => ({ status: 'error', message: 'HCM Offline' }),
    });

    // Act & Assert
    await expect(service.requestTimeOff('emp-123', 'loc-ny', 2)).rejects.toThrow(
      InternalServerErrorException,
    );

    // Assert: The balance MUST NOT be deducted locally because the sync failed
    const balance = await service.getLocalBalance('emp-123', 'loc-ny');
    expect(balance.balanceDays).toBe(10); // Still 10!

    // Verify the request state was captured as a failure
    const requestRepo = dataSource.getRepository(TimeOffRequest);
    const requests = await requestRepo.find();
    expect(requests[0].status).toBe(RequestStatus.HCM_SYNC_FAILED);
  });
});