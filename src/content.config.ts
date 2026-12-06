import { defineCollection, z } from "astro:content";
import { metaLoader, pageLoader } from "@fumadocs/astro/loaders";
import { pageSchema } from "fumadocs-core/source/schema";
import locales from "./data/locales.json";

const localeSchema = z.enum(
  locales.map(({ code }) => code) as [string, ...string[]],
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
      contentStatus: z.enum(["summary", "source-only", "fallback"]).optional(),
      translationStatus: z.enum(["original", "ai-translated"]).optional(),
      sourceTitle: z.string().optional(),
      sourceUrl: z.string().url().optional(),
      license: z.literal("CC-BY-SA-4.0").optional(),
    }),
  }),
  meta: defineCollection({ loader: metaLoader() }),
};
