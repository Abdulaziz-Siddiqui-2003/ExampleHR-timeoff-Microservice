import { 
  Entity, 
  Column, 
  PrimaryGeneratedColumn, 
  CreateDateColumn, 
  UpdateDateColumn 
} from 'typeorm';

export enum RequestStatus {
  PENDING = 'PENDING',
  HCM_SYNC_SUCCESS = 'HCM_SYNC_SUCCESS',
  HCM_SYNC_FAILED = 'HCM_SYNC_FAILED',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
}

@Entity('time_off_requests')
export class TimeOffRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  employeeId: string;

  @Column({ type: 'varchar' })
  locationId: string;

  @Column({ type: 'float' })
  requestedDays: number;

  @Column({
    type: 'varchar',
    enum: RequestStatus,
    default: RequestStatus.PENDING,
  })
  status: RequestStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}