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

export default createPress(
  toFumadocsSource(await getCollection("docs"), await getCollection("meta")),
  { i18n, loaderPlugins: [slugsPlugin(slugsFromData())] },
).config({
  preset: recommendedPreset({
    ogImage: { options: { fonts: [{ name: "Geist", data: geistVietnamese }] } },
  }),
  site: {
    name: "Oh Wiki",
  },
  ui: {
    translations,
    layoutProps: {
      githubUrl: "https://github.com/oh-io-vn/wiki",
    },
  },
});
