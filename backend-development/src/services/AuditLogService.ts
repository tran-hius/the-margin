import {
  IAuditLogProps,
  IAuditLogQueryFilter,
  ICreateAuditLogDto,
} from '../interfaces/audit-log.interface.js';
import { AuditLogRepository } from '../repositories/AuditLogRepository.js';
import { IAuditLogRepository } from '../repositories/interfaces/IAuditLogRepository.js';
import { PaginatedResult } from '../types/api.types.js';
import { logger } from '../utils/Logger.js';

export class AuditLogService {
  private readonly auditLogRepository: IAuditLogRepository;

  constructor(
    auditLogRepository: IAuditLogRepository = new AuditLogRepository(),
  ) {
    this.auditLogRepository = auditLogRepository;
  }

  /**
   * Records an audit event without letting logging failures break primary mutations.
   */
  public async log(dto: ICreateAuditLogDto): Promise<void> {
    try {
      await this.auditLogRepository.create(dto);
    } catch (error) {
      logger.warn({ err: error, action: dto.action }, 'AuditLogService.log failed');
    }
  }

  public async getRecentLogs(limit = 20): Promise<IAuditLogProps[]> {
    const items = await this.auditLogRepository.findRecent(limit);
    return items.map((item) => item.toJSON());
  }

  public async getLogs(
    filter: IAuditLogQueryFilter,
  ): Promise<PaginatedResult<IAuditLogProps>> {
    const result = await this.auditLogRepository.findMany(filter);
    return {
      items: result.items.map((item) => item.toJSON()),
      pagination: result.pagination,
    };
  }
}
