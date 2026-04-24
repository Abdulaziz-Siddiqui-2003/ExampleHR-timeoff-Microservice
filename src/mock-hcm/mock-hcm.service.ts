import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class MockHcmService {
  // In-memory database representing the external "Source of Truth"
  private externalBalances = [
    { employeeId: 'emp-123', locationId: 'loc-ny', balanceDays: 10 },
    { employeeId: 'emp-456', locationId: 'loc-ldn', balanceDays: 25 },
  ];

  deductTimeOff(employeeId: string, locationId: string, deductDays: number) {
    const record = this.externalBalances.find(
      (b) => b.employeeId === employeeId && b.locationId === locationId,
    );

    // Defensive check: Do the employee and location exist in the HCM?
    if (!record) {
      throw new BadRequestException({
        status: 'error',
        errorCode: 'INVALID_DIMENSIONS',
        message: 'Employee or location not found in external HCM.',
      });
    }

    // Defensive check: Do they have enough days?
    if (record.balanceDays < deductDays) {
      throw new BadRequestException({
        status: 'error',
        errorCode: 'INSUFFICIENT_BALANCE',
        message: `Employee only has ${record.balanceDays} days remaining.`,
      });
    }

    // Success: Deduct the days and return the transaction receipt
    record.balanceDays -= deductDays;

    return {
      status: 'success',
      newBalance: record.balanceDays,
      transactionId: `txn-${Math.floor(Math.random() * 10000)}`,
    };
  }

  getBatchBalances() {
    return {
      timestamp: new Date().toISOString(),
      data: this.externalBalances,
    };
  }
}