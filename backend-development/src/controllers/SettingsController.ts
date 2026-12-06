import { Request, Response } from 'express';
import { IUpdateSiteSettingsDto } from '../interfaces/settings.interface.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { SettingsService } from '../services/SettingsService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class SettingsController {
  private readonly settingsService: SettingsService;
  private readonly auditLogService: AuditLogService;

  constructor(
    settingsService: SettingsService,
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.settingsService = settingsService;
    this.auditLogService = auditLogService;
  }

  public getSettings = async (_req: Request, res: Response): Promise<void> => {
    const settings = await this.settingsService.getSettings();
    ApiResponse.success(res, settings, 'Site settings retrieved successfully');
  };

  public updateSettings = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const dto = req.body as IUpdateSiteSettingsDto;
    const updated = await this.settingsService.updateSettings(dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'settings.updated',
      entityType: 'settings',
      entityId: 'global',
      metadata: { keys: Object.keys(dto) },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, updated, 'Site settings updated successfully');
  };

  public resetSettings = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const reset = await this.settingsService.resetSettings();
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'settings.reset',
      entityType: 'settings',
      entityId: 'global',
      metadata: null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, reset, 'Site settings reset successfully');
  };
}
