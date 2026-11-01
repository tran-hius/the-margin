import {
  IAboutProfile,
  ISeoSettings,
  ISiteSettingsProps,
  ISocialLinks,
} from '../interfaces/settings.interface.js';

export class SiteSettings {
  public readonly blogName: string;
  public readonly blogTagline: string;
  public readonly description: string;
  public readonly authorName: string;
  public readonly authorRole: string;
  public readonly authorBio: string;
  public readonly authorAvatar: string;
  public readonly authorLocation: string;
  public readonly newsletterHeadline: string;
  public readonly newsletterDescription: string;
  public readonly socialLinks: ISocialLinks;
  public readonly seo: ISeoSettings;
  public readonly about: IAboutProfile;
  public readonly updatedAt: Date;

  constructor(props: ISiteSettingsProps) {
    this.blogName = props.blogName;
    this.blogTagline = props.blogTagline;
    this.description = props.description;
    this.authorName = props.authorName;
    this.authorRole = props.authorRole;
    this.authorBio = props.authorBio;
    this.authorAvatar = props.authorAvatar;
    this.authorLocation = props.authorLocation;
    this.newsletterHeadline = props.newsletterHeadline;
    this.newsletterDescription = props.newsletterDescription;
    this.socialLinks = props.socialLinks;
    this.seo = props.seo;
    this.about = props.about;
    this.updatedAt = props.updatedAt;
  }

  public toJSON(): ISiteSettingsProps {
    return {
      blogName: this.blogName,
      blogTagline: this.blogTagline,
      description: this.description,
      authorName: this.authorName,
      authorRole: this.authorRole,
      authorBio: this.authorBio,
      authorAvatar: this.authorAvatar,
      authorLocation: this.authorLocation,
      newsletterHeadline: this.newsletterHeadline,
      newsletterDescription: this.newsletterDescription,
      socialLinks: this.socialLinks,
      seo: this.seo,
      about: this.about,
      updatedAt: this.updatedAt,
    };
  }
}
