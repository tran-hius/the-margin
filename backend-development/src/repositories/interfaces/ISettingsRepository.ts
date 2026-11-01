import { SiteSettings } from '../../entities/SiteSettings.js';
import { ISiteSettingsData } from '../../interfaces/settings.interface.js';

export interface ISettingsRepository {
  getSettings(): Promise<SiteSettings | null>;
  upsertSettings(data: ISiteSettingsData): Promise<SiteSettings>;
}
