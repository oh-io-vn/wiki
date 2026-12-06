import { getCollection } from "astro:content";
import locales from "../data/locales.json";

const localeNames = new Map(locales.map(({ code, name }) => [code, name]));

export async function getContentIndexPages(locale?: string) {
  const entries = await getCollection("docs");
  return entries
    .filter(({ data }) => data.noindex !== true && (!locale || data.locale === locale))
    .map(({ id, data }) => {
      const segments = id.replace(/\.(?:md|mdx)$/i, "").split("/");
      const pageLocale = data.locale;
      const slug = data.slug ?? segments.slice(1).join("/");
      const path = data.contentType === "home" ? `/${pageLocale}` : `/${pageLocale}/${slug}`;

      return {
        title: data.title,
        description: data.description,
        locale: pageLocale,
        language: localeNames.get(pageLocale) ?? pageLocale,
        type: data.contentType,
        ...(data.contentStatus ? { status: data.contentStatus } : {}),
        ...(data.sourceLocale ? { sourceLocale: data.sourceLocale } : {}),
        ...(data.translationStatus ? { translationStatus: data.translationStatus } : {}),
        url: new URL(path, "https://wiki.oh.io.vn").href,
        markdownUrl: new URL(`${path}.md`, "https://wiki.oh.io.vn").href,
        ...(data.sourceUrl
          ? {
              source: {
                title: data.sourceTitle,
                url: data.sourceUrl,
                license: data.license,
              },
            }
          : {}),
      };
    })
    .sort((left, right) =>
      left.locale.localeCompare(right.locale) || left.title.localeCompare(right.title),
    );
}
