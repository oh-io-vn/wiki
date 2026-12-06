import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const routePaths = JSON.parse(
  await readFile(join(root, "src/data/legacy-article-paths.json"), "utf8"),
);
const localeData = JSON.parse(
  await readFile(join(root, "src/data/locales.json"), "utf8"),
);
const locales = Object.fromEntries(
  localeData.map(({ code, englishName }) => [code, englishName]),
);

const routes = routePaths.map((route) => {
  const match = /^\/([a-z]{2})\/(.+)$/.exec(route);
  if (!match || !(match[1] in locales)) throw new Error(`Unsupported route: ${route}`);
  return { route, lang: match[1], slug: decodeURIComponent(match[2]) };
});

const unique = new Map(routes.map((route) => [route.route, route]));
if (unique.size !== routePaths.length) {
  throw new Error("The legacy route list contains duplicate paths.");
}

const groups = Map.groupBy([...unique.values()], ({ lang }) => lang);
const articles = new Map();
const headers = {
  "User-Agent": "OhWiki/1.0 (https://oh.io.vn; static article restoration)",
};

for (const [lang, items] of groups) {
  const api = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  for (const [key, value] of Object.entries({
    action: "query",
    format: "json",
    prop: "extracts|info",
    exintro: "1",
    explaintext: "1",
    redirects: "1",
    inprop: "url",
    titles: items.map(({ slug }) => slug.replaceAll("_", " ")).join("|"),
  })) {
    api.searchParams.set(key, value);
  }

  const response = await fetch(api, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${lang} Wikipedia returned ${response.status}`);
  const data = await response.json();
  const pages = Object.values(data.query?.pages ?? {}).filter((page) => !page.missing);
  const redirects = new Map(
    (data.query?.redirects ?? []).map(({ from, to }) => [titleKey(from), titleKey(to)]),
  );
  const normalized = new Map(
    (data.query?.normalized ?? []).map(({ from, to }) => [titleKey(from), titleKey(to)]),
  );
  const pagesByTitle = new Map(pages.map((page) => [titleKey(page.title), page]));

  for (const item of items) {
    const requested = titleKey(item.slug.replaceAll("_", " "));
    const canonical = redirects.get(requested) ?? normalized.get(requested) ?? requested;
    let page = pagesByTitle.get(canonical) ?? pagesByTitle.get(requested);
    if (!page?.extract?.trim()) {
      const summaryUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.slug)}`;
      const summaryResponse = await fetch(summaryUrl, {
        headers,
        signal: AbortSignal.timeout(30_000),
      });
      if (summaryResponse.ok) {
        const summary = await summaryResponse.json();
        page = {
          ...page,
          title: summary.title ?? page?.title,
          extract: summary.extract ?? page?.extract,
          canonicalurl:
            summary.content_urls?.desktop?.page ?? page?.canonicalurl,
          lastrevid: summary.api_metadata?.revision ?? page?.lastrevid,
        };
      }
    }
    articles.set(item.route, {
      ...item,
      title: page?.title ?? item.slug.replaceAll("_", " "),
      extract: page?.extract?.trim() ?? "",
      sourceUrl: page?.canonicalurl ?? wikipediaSearchUrl(lang, item.slug),
      revisionId: page?.lastrevid ?? null,
    });
  }
}

for (const article of articles.values()) {
  const baseFile = safeFileName(article.slug);
  const articleDir = join(root, "content", article.lang);
  const localizedPath = join(articleDir, `${baseFile}.mdx`);
  const oldBaseFile = article.slug.replaceAll("?", "%3F");
  const sourceUrl = article.revisionId
    ? `${article.sourceUrl}?oldid=${article.revisionId}`
    : article.sourceUrl;
  const description = article.extract
    ? article.extract.replace(/\s+/g, " ").slice(0, 180)
    : `This article is restored at ${article.route} with a link to its ${locales[article.lang]} Wikipedia source.`;
  const safeSlug = JSON.stringify(encodeRouteSegment(article.slug));
  const safeTitle = JSON.stringify(article.title);
  const safeDescription = JSON.stringify(description);
  const safeSourceUrl = JSON.stringify(sourceUrl);
  const safeSourceTitle = JSON.stringify(article.title);
  const summary = escapeMarkdownText(article.extract);
  const citation = `[${escapeMarkdownLink(article.title)}](${sourceUrl})`;
  const body = article.extract
    ? `## ${article.lang === "vi" ? "Tóm lược" : "Summary"}\n\n${summary}\n\n## Source and license\n\nAdapted and shortened from ${citation}, by Wikipedia contributors. The source text is available under the [Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/). This summary is formatted for Oh Wiki.\n`
    : `## Summary\n\nA summary is not available in the ${locales[article.lang]} source edition yet. Use the source link below to read the original article.\n\n## Source and license\n\n${citation}\n`;
  const sourceMetadata = `locale: ${article.lang}\nsourceLocale: ${article.lang}\ncontentType: article\ncontentStatus: ${article.extract ? "summary" : "source-only"}\ntranslationStatus: original\nsourceTitle: ${safeSourceTitle}\nsourceUrl: ${safeSourceUrl}\nlicense: CC-BY-SA-4.0\n`;

  await mkdir(dirname(localizedPath), { recursive: true });
  if (oldBaseFile !== baseFile) {
    await rm(join(articleDir, `${oldBaseFile}.mdx`), { force: true });
  }
  await rm(localizedPath.replace(/\.mdx$/, ".md"), { force: true });
  await writeFile(
    localizedPath,
    `---\ntitle: ${safeTitle}\ndescription: ${safeDescription}\nslug: ${safeSlug}\n${sourceMetadata}---\n\n${body}`,
    "utf8",
  );

  if (article.lang !== "en") {
    const englishDir = join(root, "content", "en");
    const fallbackPath = join(englishDir, `${baseFile}.mdx`);
    const fallbackTitle = JSON.stringify(article.title);
    const fallbackDescription = JSON.stringify(
      `The original article is available in ${locales[article.lang]}.`,
    );
    const fallbackMetadata = `locale: en\ncontentType: article\ncontentStatus: fallback\nsourceTitle: ${safeSourceTitle}\nsourceUrl: ${safeSourceUrl}\nlicense: CC-BY-SA-4.0\nnoindex: true\n`;
    await mkdir(dirname(fallbackPath), { recursive: true });
    if (oldBaseFile !== baseFile) {
      await rm(join(englishDir, `${oldBaseFile}.mdx`), { force: true });
    }
    await rm(fallbackPath.replace(/\.mdx$/, ".md"), { force: true });
    await writeFile(
      fallbackPath,
      `---\ntitle: ${fallbackTitle}\ndescription: ${fallbackDescription}\nslug: ${safeSlug}\n${fallbackMetadata}---\n\n## Summary\n\nThe restored summary is available in ${locales[article.lang]}. This English version has not been prepared yet.\n\n## Source and license\n\nAdapted and shortened from ${citation}, by Wikipedia contributors. The source text is available under the [Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/).\n`,
      "utf8",
    );
  }
}

const missing = [...articles.values()].filter(({ extract }) => !extract);
const summary = {
  routes: routes.length,
  uniqueRoutes: unique.size,
  locales: [...groups.keys()],
  articlesWithSummary: articles.size - missing.length,
  articlesWithoutSummary: missing.map(({ route }) => route),
};
const articleSlugs = [...new Set([...articles.values()].map(({ slug }) => encodeRouteSegment(slug)))].sort(
  (left, right) => left.localeCompare(right),
);
const englishMeta = {
  pages: [
    "index",
    "---Restored articles---",
    ...articleSlugs,
    "---Guides---",
    "getting-started",
    "formats",
    "licensing",
  ],
};
const vietnameseMeta = {
  pages: [
    "index",
    "---Bài viết được phục hồi---",
    ...articleSlugs,
    "---Hướng dẫn---",
    "getting-started",
    "formats",
    "licensing",
  ],
};
await mkdir(join(root, "content/en"), { recursive: true });
await mkdir(join(root, "content/vi"), { recursive: true });
await writeFile(
  join(root, "content/en/meta.json"),
  `${JSON.stringify(englishMeta, null, 2)}\n`,
  "utf8",
);
await writeFile(
  join(root, "content/vi/meta.json"),
  `${JSON.stringify(vietnameseMeta, null, 2)}\n`,
  "utf8",
);
await writeFile(
  join(root, "src/data/legacy-article-import-report.json"),
  `${JSON.stringify(summary, null, 2)}\n`,
  "utf8",
);
console.log(JSON.stringify(summary, null, 2));

function titleKey(value) {
  return value.replaceAll("_", " ").trim().toLocaleLowerCase();
}

function safeFileName(value) {
  return value
    .replaceAll("?", "__question__")
    .replaceAll("<", "__lt__")
    .replaceAll(">", "__gt__")
    .replaceAll(":", "__colon__")
    .replaceAll('"', "__quote__")
    .replaceAll("/", "__slash__")
    .replaceAll("\\", "__backslash__")
    .replaceAll("|", "__pipe__")
    .replaceAll("*", "__star__");
}

function escapeMarkdownText(value) {
  return value
    .replace(/<|>/g, (character) => (character === "<" ? "&lt;" : "&gt;"))
    .replace(/[{}]/g, (character) => (character === "{" ? "&#123;" : "&#125;"))
    .replace(/([\\`*_\[\]])/g, "\\$1")
    .replace(/\r?\n/g, " ")
    .trim();
}

function escapeMarkdownLink(value) {
  return value.replace(/[\\\[\]()]/g, "\\$&");
}

function wikipediaSearchUrl(lang, title) {
  return `https://${lang}.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(title)}`;
}

function encodeRouteSegment(value) {
  return encodeURI(value)
    .replaceAll("#", "%23")
    // GitHub Pages treats %3F as a query delimiter, so keep question marks out of generated paths.
    .replaceAll("?", "-question")
    .replaceAll("'", "%27");
}
