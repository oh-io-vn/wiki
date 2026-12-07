import { defineCollection, z } from "astro:content";
import { metaLoader, pageLoader } from "@fumadocs/astro/loaders";
import { pageSchema } from "fumadocs-core/source/schema";
import locales from "./data/locales.json";

const localeSchema = z.enum(
  locales.map(({ code }) => code) as [string, ...string[]],
);
const researchDateSchema = z.preprocess(
  (value) =>
    value instanceof Date && !Number.isNaN(value.valueOf())
      ? value.toISOString().slice(0, 10)
      : value,
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
);

export const collections = {
  docs: defineCollection({
    loader: pageLoader(),
    schema: pageSchema.extend({
      slug: z.string().optional(),
      noindex: z.boolean().optional(),
      locale: localeSchema,
      sourceLocale: localeSchema.optional(),
      contentType: z.enum(["article", "guide", "home"]),
      contentStatus: z.enum(["summary", "researched", "source-only", "fallback"]).optional(),
      researchDate: researchDateSchema.optional(),
      translationStatus: z.enum(["original", "localized", "ai-translated"]).optional(),
      sourceTitle: z.string().optional(),
      sourceUrl: z.string().url().optional(),
      license: z.literal("CC-BY-SA-4.0").optional(),
    }),
  }),
  meta: defineCollection({ loader: metaLoader() }),
};
