const { z } = require('zod');
const { SITE_CONTENT_KEYS } = require('../models/SiteContent');

const stringField = (maxLen = 500) => z.string().trim().max(maxLen).optional();

// Rules section validation
const ruleItemSchema = z.object({
  id: z.string().trim().min(1).max(50),
  code: z.string().trim().max(50).optional(),
  title: z.string().trim().max(200),
  summary: z.string().trim().max(500).optional(),
  note: z.string().trim().max(2000).optional(),
  items: z.array(z.string().trim().max(2000)).max(20),
});

const rulesSectionsSchema = z.array(ruleItemSchema).max(10);

// About section validation
const valueItemSchema = z.object({
  title: z.string().trim().max(200),
  description: z.string().trim().max(1000),
});

const roleItemSchema = z.object({
  role: z.string().trim().max(50),
  title: z.string().trim().max(100),
  description: z.string().trim().max(1000),
});

const aboutSectionsSchema = z.object({
  intro: stringField(2000),
  mission: stringField(2000),
  vision: stringField(2000),
  values: z.array(valueItemSchema).max(10).optional().default([]),
  roles: z.array(roleItemSchema).max(10).optional().default([]),
}).passthrough();

// Support section validation
const faqItemSchema = z.object({
  id: z.string().trim().min(1).max(50),
  question: z.string().trim().max(500),
  answer: z.string().trim().max(3000),
});

const faqGroupSchema = z.object({
  id: z.string().trim().min(1).max(50),
  category: z.string().trim().max(200),
  items: z.array(faqItemSchema).max(30),
});

const supportSectionsSchema = z.array(faqGroupSchema).max(10);

// Criteria notes section validation
const criteriaNotesSectionsSchema = z.object({
  formulaTitle: stringField(200),
  formulaText: stringField(5000),
  noteTitle: stringField(200),
  notes: z.array(z.string().trim().max(1000)).max(10).optional().default([]),
}).passthrough();

// Contact info section validation
const contactInfoSectionsSchema = z.object({
  organization: stringField(300),
  address: stringField(500),
  email: z.string().email('Email không hợp lệ').max(200).optional(),
  hotline: stringField(100),
  workingHours: stringField(300),
  mapUrl: stringField(500).optional(),
}).passthrough();

// Home section validation (shape khớp với trang công khai: hero, cta, pillars, about)
const homeSectionsSchema = z.object({
  hero: z.object({ line1: stringField(200), line2: stringField(200) }).optional(),
  description: stringField(1000).optional(),
  ctaPrimary: z.object({ label: stringField(100), to: stringField(200) }).optional(),
  ctaSecondary: z.object({ label: stringField(100), to: stringField(200) }).optional(),
  pillars: z.array(z.object({ num: stringField(20), title: stringField(200), desc: stringField(1000) })).max(6).optional().default([]),
  about: z.object({ label: stringField(100), title: stringField(200), highlight: stringField(200), desc: stringField(2000), btnLabel: stringField(100), btnTo: stringField(200) }).optional(),
}).passthrough();

// Footer section validation (shape khớp với trang công khai: institutionName, sloganParts, hotline)
const footerSectionsSchema = z.object({
  institutionName: stringField(200),
  sloganParts: z.array(z.object({ text: stringField(200), highlight: z.boolean().optional() })).max(6).optional().default([]),
  description: stringField(1000).optional(),
  address: stringField(500).optional(),
  email: z.string().email('Email không hợp lệ').max(200).optional(),
  hotline: stringField(100).optional(),
  copyright: stringField(200).optional(),
}).passthrough();

// Map key -> sections schema
const sectionsSchemaMap = {
  home: homeSectionsSchema,
  footer: footerSectionsSchema,
  rules: rulesSectionsSchema,
  about: aboutSectionsSchema,
  support: supportSectionsSchema,
  criteria_notes: criteriaNotesSectionsSchema,
  contact_info: contactInfoSectionsSchema,
};

const titleSchema = z.string().trim().max(200).optional();
const subtitleSchema = z.string().trim().max(500).optional();

/** Schema body cập nhật site content - validate sections theo key */
const updateSiteContentBodySchema = z.object({
  title: titleSchema,
  subtitle: subtitleSchema,
  sections: z.custom((_val) => true, { message: 'sections không hợp lệ cho key này' }),
}).refine((_data) => {
  // Validation sẽ được kiểm tra lại trong controller dựa trên key
  return true;
});

const siteContentKeyParamsSchema = z.object({
  key: z.enum(SITE_CONTENT_KEYS),
});

const siteContentQuerySchema = z.object({
  includeDefaults: z.coerce.boolean().optional().default(false),
});

module.exports = {
  updateSiteContentBodySchema,
  siteContentKeyParamsSchema,
  siteContentQuerySchema,
  sectionsSchemaMap,
  titleSchema,
  subtitleSchema,
};