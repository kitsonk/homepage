import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { satteri, satteriHeadingIdsPlugin } from "@astrojs/markdown-satteri";
import { fileURLToPath } from "node:url";
import githubAlerts from "./utils/markdown/githubAlerts.ts";
import headingAnchors from "./utils/markdown/headingAnchors.ts";

export default defineConfig({
  output: "server",
  // Images are optimised at build time (Sharp) in prerendered pages; compile
  // keeps the adapter from binding a Cloudflare IMAGES service. Sessions are
  // unused, so keep that off too rather than binding SESSION (KV).
  session: false,
  adapter: cloudflare({ imageService: "compile" }),
  image: { layout: "constrained", responsiveStyles: true },
  build: { format: "file" },
  compressHTML: true, // lossless whitespace mode (default strips inter-element whitespace)
  trailingSlash: "never", // URL space parity: /blog works, /blog/ does not
  markdown: {
    processor: satteri({
      features: { gfm: true, smartPunctuation: false },
      mdastPlugins: [githubAlerts()],
      // satteriHeadingIdsPlugin must run first: Astro injects heading ids after plugins,
      // and headingAnchors needs the id to build each anchor href.
      hastPlugins: [satteriHeadingIdsPlugin(), headingAnchors()],
    }),
    shikiConfig: { theme: "css-variables" },
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: [{ find: "@/", replacement: fileURLToPath(new URL("./", import.meta.url)) }],
    },
  },
});
