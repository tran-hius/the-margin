import { IAuditLogProps } from '../interfaces/audit-log.interface.js';

export class AuditLog {
  public readonly id: number;
  public readonly adminId: number | null;
  public readonly adminEmail: string | null;
  public readonly action: string;
  public readonly entityType: string;
  public readonly entityId: string | null;
  public readonly metadata: Record<string, unknown> | null;
  public readonly ipAddress: string | null;
  public readonly createdAt: Date;

  constructor(props: IAuditLogProps) {
    this.id = props.id;
    this.adminId = props.adminId ?? null;
    this.adminEmail = props.adminEmail ?? null;
    this.action = props.action;
    this.entityType = props.entityType;
    this.entityId = props.entityId ?? null;
    this.metadata = props.metadata ?? null;
    this.ipAddress = props.ipAddress ?? null;
    this.createdAt = props.createdAt;
  }

  public toJSON(): IAuditLogProps {
    return {
      id: this.id,
      adminId: this.adminId,
      adminEmail: this.adminEmail,
      action: this.action,
      entityType: this.entityType,
      entityId: this.entityId,
      metadata: this.metadata,
      ipAddress: this.ipAddress,
      createdAt: this.createdAt,
    };
  }
}
