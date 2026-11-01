import { Request, Response } from 'express';
import { IUpdateSiteSettingsDto } from '../interfaces/settings.interface.js';
import { SettingsService } from '../services/SettingsService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class SettingsController {
  private readonly settingsService: SettingsService;

  constructor(settingsService: SettingsService) {
    this.settingsService = settingsService;
  }

  public getSettings = async (_req: Request, res: Response): Promise<void> => {
    const settings = await this.settingsService.getSettings();
    ApiResponse.success(
      res,
      settings,
      'Site settings retrieved successfully',
    );
  };

  public updateSettings = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const dto = req.body as IUpdateSiteSettingsDto;
    const updated = await this.settingsService.updateSettings(dto);
    ApiResponse.success(res, updated, 'Site settings updated successfully');
  };

  public resetSettings = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const reset = await this.settingsService.resetSettings();
    ApiResponse.success(res, reset, 'Site settings reset successfully');
  };
}
