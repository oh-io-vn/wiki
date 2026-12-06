import type { APIRoute } from "astro";
import locales from "../data/locales.json";
import { getContentIndexPages } from "../lib/content-index";

export const prerender = true;

export const GET: APIRoute = async () => {
  const localeIndexes = await Promise.all(
    locales.map(async ({ code, name }) => ({
      locale: code,
      language: name,
      pageCount: (await getContentIndexPages(code)).length,
      indexUrl: new URL(`/content-index/${code}.json`, "https://wiki.oh.io.vn").href,
    })),
  );

  return new Response(
    `${JSON.stringify({
      schemaVersion: 1,
      site: "https://wiki.oh.io.vn",
      localeCount: localeIndexes.length,
      pageCount: localeIndexes.reduce((count, item) => count + item.pageCount, 0),
      locales: localeIndexes,
    })}\n`,
    {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    },
  );
};
