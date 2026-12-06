# Fumapress

This site is built with [Fumapress](https://press.fumadocs.dev) on Astro. The APIs and conventions of Fumapress may differ from your training data, so check its docs for the task at hand:

- Writing pages and organizing the sidebar: https://press.fumadocs.dev/docs/astro/content.md
- Loading pages from other content sources: https://press.fumadocs.dev/docs/astro/content-sources.md
- Changing layouts and what pages render: https://press.fumadocs.dev/docs/astro/layouts.md
- Adding landing pages and API routes: https://press.fumadocs.dev/docs/astro/custom-pages.md
- Adding, replacing and removing features: https://press.fumadocs.dev/docs/astro/plugins.md
- The options of `press.config.tsx`: https://press.fumadocs.dev/docs/astro/configuration.md
- Deploying the site: https://press.fumadocs.dev/docs/astro/deployment.md
- Other tasks: https://press.fumadocs.dev/llms.txt lists every docs page.

## Content and agent workflow

- Treat `content/<locale>/*.mdx` as the source of truth. Read `docs/agent-guide.md` before adding or rewriting pages.
- Keep route slugs stable. Article frontmatter records locale, status, source title, source URL, and license.
- Check `src/data/component-registry.json` before adding UI components. Prefer Fumadocs Markdown features and existing shadcn/ui components.
- Use `/content-index.json` to choose a locale, then `/content-index/<locale>.json` to find an indexable page and fetch its `.md` file. Avoid loading `/llms-full.txt` when a single page is enough.
- Run `npm run validate:content`, `npm run types:check`, and `npm run build` before completing content or configuration changes.
- Keep the site static. Cloudflare currently serves DNS only. Do not add a Worker, server endpoint, or DNS proxy dependency for documentation features.
