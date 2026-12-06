export interface IAuditLogProps {
  id: number;
  adminId: number | null;
  adminEmail?: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
}

export interface ICreateAuditLogDto {
  adminId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

export interface IAuditLogQueryFilter {
  page: number;
  limit: number;
  action?: string;
  entityType?: string;
}
