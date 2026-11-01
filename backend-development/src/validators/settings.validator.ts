import { z } from 'zod';

const aboutConvictionSchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().min(1).max(2000),
});

const aboutSkillGroupSchema = z.object({
  category: z.string().trim().min(1).max(200),
  items: z.array(z.string().trim().min(1).max(200)),
});

const aboutBookItemSchema = z.object({
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().min(1).max(200),
  year: z.string().trim().max(50),
  note: z.string().trim().max(2000),
});

export const updateSettingsSchema = z.object({
  body: z.object({
    blogName: z.string().trim().min(1).max(200).optional(),
    blogTagline: z.string().trim().max(1000).optional(),
    description: z.string().trim().max(3000).optional(),
    authorName: z.string().trim().min(1).max(200).optional(),
    authorRole: z.string().trim().max(300).optional(),
    authorBio: z.string().trim().max(3000).optional(),
    authorAvatar: z.string().trim().max(1000).optional(),
    authorLocation: z.string().trim().max(200).optional(),
    newsletterHeadline: z.string().trim().max(300).optional(),
    newsletterDescription: z.string().trim().max(2000).optional(),
    socialLinks: z
      .object({
        github: z.string().trim().max(500).optional(),
        twitter: z.string().trim().max(500).optional(),
        linkedin: z.string().trim().max(500).optional(),
        substack: z.string().trim().max(500).optional(),
        rss: z.string().trim().max(500).optional(),
      })
      .optional(),
    seo: z
      .object({
        defaultTitle: z.string().trim().max(300).optional(),
        defaultDescription: z.string().trim().max(2000).optional(),
        ogImage: z.string().trim().max(1000).optional(),
      })
      .optional(),
    about: z
      .object({
        subtitle: z.string().trim().max(1000).optional(),
        philosophyTitle: z.string().trim().max(300).optional(),
        philosophyContent: z.string().trim().max(10000).optional(),
        backgroundTitle: z.string().trim().max(300).optional(),
        backgroundContent: z.string().trim().max(10000).optional(),
        convictionsTitle: z.string().trim().max(300).optional(),
        convictions: z.array(aboutConvictionSchema).optional(),
        skills: z.array(aboutSkillGroupSchema).optional(),
        readingList: z.array(aboutBookItemSchema).optional(),
      })
      .optional(),
  }),
});
