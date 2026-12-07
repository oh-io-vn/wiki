import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const localeData = JSON.parse(
  await readFile(join(root, "src/data/locales.json"), "utf8"),
);
const localeCodes = new Set(localeData.map(({ code }) => code));
const errors = [];
const routes = new Map();
const homeLocales = new Set();
const statusCounts = new Map();
const articleMatrix = new Map();

for (const file of await listFiles(join(root, "content"), ".mdx")) {
  const source = await readFile(file, "utf8");
  const parsed = parseFrontmatter(source, file);
  if (!parsed) continue;

  const { data, body } = parsed;
  const relativePath = relative(join(root, "content"), file);
  const directoryLocale = relativePath.split(/[\\/]/, 1)[0];

  if (!localeCodes.has(data.locale)) {
    errors.push(`${relativePath}: locale '${data.locale ?? ""}' is not in locales.json`);
  }
  if (data.locale !== directoryLocale) {
    errors.push(`${relativePath}: locale metadata does not match the content directory`);
  }
  if (!data.title?.trim()) errors.push(`${relativePath}: title is required`);
  if (!data.description?.trim()) errors.push(`${relativePath}: description is required`);
  if (!["article", "guide", "home"].includes(data.contentType)) {
    errors.push(`${relativePath}: contentType must be article, guide, or home`);
  }

  const fileSegments = relativePath.replace(/\.mdx$/i, "").split(/[\\/]/);
  const fallbackSlug = fileSegments.slice(1).join("/");
  const slug = data.slug ?? fallbackSlug;
  const route = data.contentType === "home" ? `/${data.locale}` : `/${data.locale}/${slug}`;
  if (routes.has(route)) errors.push(`${relativePath}: duplicate route ${route}`);
  else routes.set(route, relativePath);

  if (data.contentType === "home") homeLocales.add(data.locale);

  if (data.contentType === "article") {
    if (!["summary", "researched", "source-only", "fallback"].includes(data.contentStatus)) {
      errors.push(`${relativePath}: contentStatus must be summary, researched, source-only, or fallback`);
    }
    if (!data.sourceTitle?.trim()) errors.push(`${relativePath}: sourceTitle is required`);
    if (!localeCodes.has(data.sourceLocale)) {
      errors.push(`${relativePath}: sourceLocale must be one of the supported locales`);
    }
    if (!["original", "localized", "ai-translated"].includes(data.translationStatus)) {
      errors.push(`${relativePath}: translationStatus must be original, localized, or ai-translated`);
    }
    if (!["summary", "researched"].includes(data.contentStatus) || data.noindex === true) {
      errors.push(`${relativePath}: every article locale must contain indexable content`);
    }
    if (data.translationStatus === "original" && data.locale !== data.sourceLocale) {
      errors.push(`${relativePath}: original content locale must match sourceLocale`);
    }
    if (["localized", "ai-translated"].includes(data.translationStatus) && data.locale === data.sourceLocale) {
      errors.push(`${relativePath}: source-language content must be marked original`);
    }
    if (data.contentStatus === "researched" && data.translationStatus === "ai-translated") {
      errors.push(`${relativePath}: researched content must be written independently for its locale, not marked ai-translated`);
    }
    if (!data.sourceUrl) {
      errors.push(`${relativePath}: sourceUrl is required`);
    } else {
      try {
        const sourceUrl = new URL(data.sourceUrl);
        if (sourceUrl.protocol !== "https:" || !sourceUrl.hostname.endsWith(".wikipedia.org")) {
          errors.push(`${relativePath}: sourceUrl must be an HTTPS Wikipedia URL`);
        }
        if (!body.includes(`(${data.sourceUrl})`)) {
          errors.push(`${relativePath}: sourceUrl must match the visible source link`);
        }
      } catch {
        errors.push(`${relativePath}: sourceUrl must be a valid absolute URL`);
      }
    }
    if (data.license !== "CC-BY-SA-4.0") {
      errors.push(`${relativePath}: license must be CC-BY-SA-4.0`);
    }
    if ((body.match(/^## .+$/gm) ?? []).length < 2) {
      errors.push(`${relativePath}: localized summary and source sections are required`);
    }
    if (data.contentStatus === "researched") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.researchDate ?? "")) {
        errors.push(`${relativePath}: researched content needs a YYYY-MM-DD researchDate`);
      }
      const headingCount = (body.match(/^## .+$/gm) ?? []).length;
      if (headingCount < 5) {
        errors.push(`${relativePath}: researched content needs at least four topic sections and a sources section`);
      }
      const researchUrls = [...new Set(
        [...body.matchAll(/\]\((https:\/\/[^\s)]+)\)/g)]
          .map((match) => match[1])
          .filter((url) => {
            const host = new URL(url).hostname;
            return !host.endsWith("wikipedia.org") && !host.endsWith("creativecommons.org");
          }),
      )];
      const researchHosts = new Set(researchUrls.map((url) => new URL(url).hostname));
      if (researchUrls.length < 3 || researchHosts.size < 2) {
        errors.push(`${relativePath}: researched content needs at least three non-Wikipedia references from two domains`);
      }
    }
    if (data.contentStatus === "fallback" && data.noindex !== true) {
      errors.push(`${relativePath}: fallback pages must set noindex: true`);
    }
    statusCounts.set(data.contentStatus, (statusCounts.get(data.contentStatus) ?? 0) + 1);
    const articleSlug = normalizeSlug(slug);
    const locales = articleMatrix.get(articleSlug) ?? new Map();
    if (locales.has(data.locale)) {
      errors.push(`${relativePath}: article '${articleSlug}' appears more than once in ${data.locale}`);
    } else {
      locales.set(data.locale, { data, relativePath, body });
      articleMatrix.set(articleSlug, locales);
    }
  } else if (data.contentStatus || data.sourceUrl || data.sourceTitle || data.license) {
    errors.push(`${relativePath}: source metadata is reserved for article pages`);
  }
}

if (!homeLocales.has("en")) errors.push("content/en/index.mdx: English fallback home page is required");

for (const [slug, localizedArticles] of articleMatrix) {
  const missing = [...localeCodes].filter((code) => !localizedArticles.has(code));
  const extra = [...localizedArticles.keys()].filter((code) => !localeCodes.has(code));
  if (missing.length || extra.length) {
    errors.push(`article '${slug}' must exist in every supported locale (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"})`);
  }
  for (const [locale, { data, relativePath }] of localizedArticles) {
    const source = [...localizedArticles.values()].find(({ data: entry }) => entry.locale === data.sourceLocale);
    if (!source) errors.push(`${relativePath}: source-language article is missing for '${slug}'`);
  }
}

const notFoundHtml = await readFile(join(root, "public/404.html"), "utf8");
const localeSetMatch = /const supportedLocales = new Set\(\[([\s\S]*?)\]\);/.exec(notFoundHtml);
if (!localeSetMatch) {
  errors.push("public/404.html: supported locale list is missing");
} else {
  const notFoundLocales = [...localeSetMatch[1].matchAll(/"([a-z]{2})"/g)].map((match) => match[1]);
  const missing = [...localeCodes].filter((code) => !notFoundLocales.includes(code));
  const extra = notFoundLocales.filter((code) => !localeCodes.has(code));
  if (missing.length || extra.length) {
    errors.push(`public/404.html: locale list differs from locales.json (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"})`);
  }
}

const registryPath = "src/data/component-registry.json";
const registry = JSON.parse(await readFile(join(root, registryPath), "utf8"));
if (registry.schemaVersion !== 1 || !Array.isArray(registry.customComponents)) {
  errors.push(`${registryPath}: unsupported or invalid component registry schema`);
} else {
  for (const component of registry.customComponents) {
    if (!component.name || !component.file || !component.export || !component.import) {
      errors.push(`${registryPath}: each component needs name, file, export, and import`);
      continue;
    }
    try {
      await readFile(join(root, component.file), "utf8");
    } catch {
      errors.push(`${registryPath}: component file '${component.file}' does not exist`);
    }
  }
}

if (errors.length > 0) {
  process.stderr.write(`${errors.map((error) => `- ${error}`).join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Validated ${routes.size} routes across ${localeCodes.size} locales. ${articleMatrix.size} articles have ${articleMatrix.size * localeCodes.size} localized pages. Article status counts: ${JSON.stringify(Object.fromEntries(statusCounts))}.\n`,
  );
}

async function listFiles(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return listFiles(path, extension);
      return entry.isFile() && entry.name.endsWith(extension) ? [path] : [];
    }),
  );
  return files.flat();
}

function parseFrontmatter(source, file) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(source);
  if (!match) {
    errors.push(`${relative(root, file)}: frontmatter is required`);
    return null;
  }

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!field) continue;
    const [, key, rawValue] = field;
    try {
      data[key] = rawValue.startsWith('"') ? JSON.parse(rawValue) : parseScalar(rawValue);
    } catch {
      errors.push(`${relative(root, file)}: invalid quoted value for ${key}`);
    }
  }
  return { data, body: match[2] };
}

function parseScalar(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

function normalizeSlug(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
