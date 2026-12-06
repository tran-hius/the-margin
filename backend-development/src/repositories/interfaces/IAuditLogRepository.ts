import { AuditLog } from '../../entities/AuditLog.js';
import {
  IAuditLogQueryFilter,
  ICreateAuditLogDto,
} from '../../interfaces/audit-log.interface.js';
import { PaginatedResult } from '../../types/api.types.js';

export interface IAuditLogRepository {
  create(data: ICreateAuditLogDto): Promise<AuditLog>;
  findRecent(limit?: number): Promise<AuditLog[]>;
  findMany(filter: IAuditLogQueryFilter): Promise<PaginatedResult<AuditLog>>;
}
