import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
// Generated from src/data/seo.mjs by scripts/gen-seo-pages.mjs.
import { mcpItems, compareItems } from "./src/data/seo-nav.mjs";
import { product } from "./src/data/product.mjs";

import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  site: "https://selvedge.sh",
  // Preserve spaces between inline elements across the Astro 7 compiler change.
  compressHTML: true,
  // This site has no server sessions; avoid provisioning an unused KV namespace.
  session: false,

  integrations: [
    starlight({
      title: "selvedge",
      // One explicit 404 route preserves the branded page without adding it
      // to Starlight's catch-all documentation routes.
      disable404Route: true,
      description: product.shortDescription,
      logo: {
        light: "./src/assets/wordmark.svg",
        dark: "./src/assets/wordmark-dark.svg",
        replacesTitle: true,
      },
      favicon: "/favicon.svg",
      head: [
        // PNG favicon fallbacks for clients that don't render the SVG favicon.
        {
          tag: "link",
          attrs: { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
        },
        {
          tag: "link",
          attrs: { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        },
        {
          tag: "meta",
          attrs: { property: "og:image", content: "https://selvedge.sh/og.png" },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:card", content: "summary_large_image" },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:image", content: "https://selvedge.sh/og.png" },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:site", content: "@notmason__" },
        },
      ],
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/masondelan/selvedge",
        },
      ],
      customCss: [
        // Self-hosted, same-origin fonts (no third-party request). Variable
        // weights cover the 400/500/600/700 the wordmark + body use.
        "@fontsource-variable/inter/index.css",
        "@fontsource-variable/jetbrains-mono/index.css",
        "./src/styles/selvedge.css",
        "./src/styles/launch.css",
      ],
      components: {
        // A minimal homepage; all documentation keeps the standard Starlight frame.
        PageFrame: "./src/components/PageFrame.astro",
        // SEO: adds JSON-LD (Organization, WebSite, SoftwareApplication,
        // FAQPage), fixes og:type on the homepage, and emits explicit
        // twitter:title / twitter:description. Wraps the default <Head>.
        Head: "./src/components/seo/Head.astro",
      },
      sidebar: [
        {
          label: "Start here",
          items: [
            { label: "What is Selvedge?", link: "/start/what-is-selvedge/" },
            { label: "Quickstart", link: "/start/quickstart/" },
            { label: "Verify your first decision", link: "/guides/verify-first-decision/" },
            { label: "Evaluate decision memory", link: "/guides/evaluate-decision-memory/" },
            { label: "Share memory between agents", link: "/guides/share-memory-between-agents/" },
            { label: "Agent lifecycle hooks", link: "/guides/agent-lifecycle-hooks/" },
            { label: "Compatibility and capabilities", link: "/reference/compatibility/" },
            { label: "How it works", link: "/start/how-it-works/" },
            { label: "Agent prompt block", link: "/prompt-block/" },
            { label: "Stop repeated mistakes", link: "/prior-attempts/" },
            { label: "Revisit a rejected approach", link: "/guides/revisit-a-rejected-approach/" },
          ],
        },
        {
          // Direct-answer pages: one page per question, phrased the way
          // people actually ask it. Same pattern as /prior-attempts/.
          label: "Answers",
          items: [
            { label: "Track the why", link: "/track-why/" },
            { label: "Agent memory", link: "/agent-memory/" },
            { label: "Audit trail", link: "/audit-trail/" },
            { label: "Concepts", link: "/concepts/" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "CLI", link: "/reference/cli/" },
            { label: "MCP tools", link: "/reference/mcp-tools/" },
            { label: "Entity paths", link: "/reference/entity-paths/" },
            { label: "Configuration", link: "/reference/configuration/" },
          ],
        },
        {
          label: "Optional client integrations",
          items: mcpItems,
        },
        {
          label: "Compare",
          items: [
            { label: "Selvedge vs. git blame", link: "/compare/git-blame/" },
            { label: "Instruction files and ADRs", link: "/compare/instructions-and-adrs/" },
            { label: "Decision-memory tools", link: "/compare/decision-memory-tools/" },
            { label: "Attribution and decision memory", link: "/compare/agent-tools/" },
            { label: "Codebase-memory servers", link: "/compare/codebase-memory-mcp-servers/" },
            { label: "Agent Trace interop", link: "/compare/agent-trace/" },
            ...compareItems,
          ],
        },
        {
          label: "Journal",
          items: [
            { label: "Engineering journal", link: "/journal/" },
            { label: "Decision migration rehearsal", link: "/journal/decision-migration-rehearsal/" },
            { label: "Decision Lab: safe retry", link: "/journal/decision-lab-safe-retry/" },
            { label: "0.3.22: faster dense recall", link: "/journal/release-0-3-22-dense-recall/" },
            { label: "Measure MCP context overhead", link: "/journal/measure-mcp-context-overhead/" },
          ],
        },
        {
          label: "Project",
          items: [
            { label: "What's new", link: "/project/changelog/" },
            { label: "Upgrading", link: "/upgrade/" },
            { label: "Roadmap", link: "/project/roadmap/" },
            { label: "FAQ", link: "/project/faq/" },
          ],
        },
      ],
      // Use explicit editorial dates; shallow checkouts can give unchanged pages
      // the checkout commit's date instead of their actual content update.
      lastUpdated: false,
      pagination: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
    }),
  ],

  // Documentation's syntax highlighter uses Node/WASM during prerendering.
  // API routes and the 404 page still run in Workers. Optimize images at build
  // time so production needs no Images binding.
  adapter: cloudflare({ imageService: "compile", prerenderEnvironment: "node" })
});
