import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
  ISiteSettingsProps,
  IUpdateSiteSettingsDto,
} from '../interfaces/settings.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { ISettingsRepository } from '../repositories/interfaces/ISettingsRepository.js';

export class SettingsService {
  private readonly settingsRepository: ISettingsRepository;
  private readonly cache: RedisCache;

  constructor(
    settingsRepository: ISettingsRepository,
    cache: RedisCache = new RedisCache(),
  ) {
    this.settingsRepository = settingsRepository;
    this.cache = cache;
  }

  public async getSettings(): Promise<ISiteSettingsProps> {
    const cacheKey = this.cache.getSettingsKey();
    const cached = await this.cache.get<ISiteSettingsProps>(cacheKey);
    if (cached) {
      return cached;
    }

    let settings = await this.settingsRepository.getSettings();
    if (!settings) {
      settings = await this.settingsRepository.upsertSettings(
        DEFAULT_SITE_SETTINGS,
      );
    }

    const result = settings.toJSON();
    await this.cache.set(cacheKey, result, this.cache.ttl.settingsSeconds);
    return result;
  }

  public async updateSettings(
    dto: IUpdateSiteSettingsDto,
  ): Promise<ISiteSettingsProps> {
    const existing = await this.getSettings();

    const merged: ISiteSettingsData = {
      blogName: dto.blogName !== undefined ? dto.blogName : existing.blogName,
      blogTagline:
        dto.blogTagline !== undefined ? dto.blogTagline : existing.blogTagline,
      description:
        dto.description !== undefined ? dto.description : existing.description,
      authorName:
        dto.authorName !== undefined ? dto.authorName : existing.authorName,
      authorRole:
        dto.authorRole !== undefined ? dto.authorRole : existing.authorRole,
      authorBio:
        dto.authorBio !== undefined ? dto.authorBio : existing.authorBio,
      authorAvatar:
        dto.authorAvatar !== undefined
          ? dto.authorAvatar
          : existing.authorAvatar,
      authorLocation:
        dto.authorLocation !== undefined
          ? dto.authorLocation
          : existing.authorLocation,
      newsletterHeadline:
        dto.newsletterHeadline !== undefined
          ? dto.newsletterHeadline
          : existing.newsletterHeadline,
      newsletterDescription:
        dto.newsletterDescription !== undefined
          ? dto.newsletterDescription
          : existing.newsletterDescription,
      socialLinks: {
        ...existing.socialLinks,
        ...(dto.socialLinks ?? {}),
      },
      seo: {
        ...existing.seo,
        ...(dto.seo ?? {}),
      },
      about: {
        ...existing.about,
        ...(dto.about ?? {}),
        convictions:
          dto.about?.convictions !== undefined
            ? dto.about.convictions
            : existing.about.convictions,
        skills:
          dto.about?.skills !== undefined
            ? dto.about.skills
            : existing.about.skills,
        readingList:
          dto.about?.readingList !== undefined
            ? dto.about.readingList
            : existing.about.readingList,
      },
    };

    const updated = await this.settingsRepository.upsertSettings(merged);
    await this.cache.invalidateSettingsCache();
    return updated.toJSON();
  }

  public async resetSettings(): Promise<ISiteSettingsProps> {
    const reset = await this.settingsRepository.upsertSettings(
      DEFAULT_SITE_SETTINGS,
    );
    await this.cache.invalidateSettingsCache();
    return reset.toJSON();
  }
}
