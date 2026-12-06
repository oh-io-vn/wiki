# Oh Wiki

A static wiki for [wiki.oh.io.vn](https://wiki.oh.io.vn), built with Fumapress on Astro, Fumadocs UI, Tailwind CSS, shadcn/ui, and TypeScript.

## Requirements

- Node.js `24`
- npm

## Run locally

```sh
npm install
npm run dev
```

## Build the static site

```sh
npm run build
npm run preview
```

Astro writes HTML, CSS, JavaScript, and other static assets to `dist/`. Fumadocs search uses a FlexSearch index generated during the build and runs in the browser.

## Locales and restored articles

Content is organized under `content/<locale>/`. The site supports `en`, `fr`, `ca`, `de`, `pt`, `ja`, `es`, `ce`, `cs`, `vi`, `pl`, `sv`, `it`, `hu`, `fi`, and `id`. All 75 restored article summaries have a localized page in every supported locale.

Legacy article paths are listed in `src/data/legacy-article-paths.json`. All 75 restored article summaries are available in the 16 supported locales. Run `node scripts/import-wikipedia-articles.mjs` to regenerate source summaries. The script retrieves content from the Wikipedia API. Standard builds use committed content and do not need network access.

## Agent and machine-readable access

Fumapress generates per-page Markdown files, `/llms-full.txt`, `/sitemap.xml`, `/rss.xml`, and `/robots.txt`. The concise `/llms.txt` points to a machine-readable locale manifest at `/content-index.json`. Fetch `/content-index/<locale>.json` to find indexable pages, then read only the selected page's Markdown. Read [the agent guide](docs/agent-guide.md) before making content changes. The shared custom UI component catalogue is `src/data/component-registry.json`.

Use `/content-index.json` to choose a locale, then `/content-index/<locale>.json` to find a page and retrieve only its Markdown file. `/llms-full.txt` contains the whole indexable corpus and is intended for broad reviews.

## Content validation

Run `npm run validate:content` to check frontmatter, locale coverage, route uniqueness, source attribution, license metadata, fallback pages, and the component registry. GitHub Actions runs this validation before type checking and the static build.

## Deployment

GitHub Actions checks types and builds the site on pull requests. A push to `main` publishes `dist/` to GitHub Pages. You can also rerun the workflow from the Actions tab.

- Node.js version `24`
- GitHub Pages source set to `GitHub Actions`
- Custom domain set to `wiki.oh.io.vn`
- Cloudflare manages DNS only. The `wiki` subdomain points to GitHub Pages in DNS-only mode.

## Project structure

```text
content/<locale>/    Localized MDX pages with a sidebar and table of contents
src/components/ui/   shadcn/ui components
src/data/            JSON data imported during the build
scripts/             Sourced article import tools
src/pages/           Astro pages and standalone Markdown pages
src/app.css          Fumadocs, Tailwind, and shadcn/ui theme
```

Add MDX pages to the appropriate locale directory to include them in the sidebar and table of contents. Put standalone Markdown pages and pages with custom HTML, CSS, or JavaScript in `src/pages/`. Prefer Fumadocs and shadcn/ui components before writing custom components.

MDX can run components and JavaScript. Only add MDX from trusted sources. This setup does not need an application server or database.
