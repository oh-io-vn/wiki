import type { APIRoute, GetStaticPaths } from "astro";
import locales from "../../data/locales.json";
import { getContentIndexPages } from "../../lib/content-index";

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  locales.map(({ code }) => ({ params: { locale: code } }));

export const GET: APIRoute = async ({ params }) => {
  const locale = locales.find(({ code }) => code === params.locale);
  if (!locale) return new Response(null, { status: 404 });

  const pages = await getContentIndexPages(locale.code);
  return new Response(
    `${JSON.stringify({
      schemaVersion: 1,
      site: "https://wiki.oh.io.vn",
      locale: locale.code,
      language: locale.name,
      pageCount: pages.length,
      pages,
    })}\n`,
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
};
