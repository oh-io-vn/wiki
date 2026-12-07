import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCollection } from "astro:content";
import { toFumadocsSource } from "@fumadocs/astro/source";
import { createPress, recommendedPreset } from "@fumapress/astro/config";
import { slugsFromData, slugsPlugin } from "fumadocs-core/source/plugins/slugs";
import { i18n, translations } from "./src/lib/i18n";

const geistVietnamese = await readFile(
  join(
    process.cwd(),
    "node_modules",
    "@fontsource-variable",
    "geist",
    "files",
    "geist-vietnamese-wght-normal.woff2",
  ),
);
const geistLatin = await readFile(
  join(
    process.cwd(),
    "node_modules",
    "@fontsource-variable",
    "geist",
    "files",
    "geist-latin-wght-normal.woff2",
  ),
);
const geistLatinExt = await readFile(
  join(
    process.cwd(),
    "node_modules",
    "@fontsource-variable",
    "geist",
    "files",
    "geist-latin-ext-wght-normal.woff2",
  ),
);

export default createPress(
  toFumadocsSource(await getCollection("docs"), await getCollection("meta")),
  { i18n, loaderPlugins: [slugsPlugin(slugsFromData())] },
).config({
  preset: recommendedPreset({
    llms: {
      filter: (page) => page.data.noindex !== true,
      section: (folder) => (folder.index !== undefined ? { collapse: true } : false),
    },
    ogImage: {
      options: {
        fonts: [
          { name: "Geist", data: geistLatin },
          { name: "Geist", data: geistLatinExt },
          { name: "Geist", data: geistVietnamese },
        ],
      },
    },
    robots: {
      additionalContent: "Content-Signal: search=yes, ai-train=no, use=reference",
    },
    search: {
      buildIndex: async function (page) {
        const data = await this.getPageData(page);
        const indexPage =
          page.data.noindex !== true && page.data.locale === page.locale;
        const structuredData = indexPage
          ? await this.getPageStructuredData(page)
          : undefined;

        return {
          id: page.locale ? `${page.locale}:${page.url}` : page.url,
          title: indexPage ? data.title : "",
          description: indexPage ? data.description : undefined,
          url: page.url,
          structuredData: structuredData ?? { headings: [], contents: [] },
        };
      },
    },
  }),
  site: {
    name: "Oh Wiki",
  },
  head: [
    {
      tag: "link",
      attrs: { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
    },
    {
      tag: "link",
      attrs: { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
    },
    {
      tag: "link",
      attrs: { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48x48.png" },
    },
  ],
  ui: {
    translations,
    layoutProps: {
      githubUrl: "https://github.com/oh-io-vn/wiki",
    },
  },
});
