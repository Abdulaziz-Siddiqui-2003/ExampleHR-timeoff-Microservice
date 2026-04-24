import { 
  Entity, 
  Column, 
  PrimaryGeneratedColumn, 
  UpdateDateColumn,
  Unique,
  Index
} from 'typeorm';

@Entity('employee_balances')
@Unique(['employeeId', 'locationId']) // Enforces the composite uniqueness
export class EmployeeBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'varchar' })
  employeeId: string;

  @Index()
  @Column({ type: 'varchar' })
  locationId: string;

  @Column({ type: 'float', default: 0 })
  balanceDays: number;

  @UpdateDateColumn()
  lastSyncedAt: Date;
}