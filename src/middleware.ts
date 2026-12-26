import { getCollection } from "astro:content";
import { defineMiddleware } from "astro:middleware";
import { findPostEntry } from "@/utils/posts.ts";
import { prefersMarkdown } from "./lib/markdown.ts";

// Only on-demand pages negotiate markdown; prerendered pages are static HTML
// served by the Workers asset layer before the Worker runs.
const MD_PAGES = new Set(["/about", "/contact", "/resume-cv"]);
const POST_PATH = /^\/posts\/[^/]+$/;

// Prerendered posts are static files at `/posts/<id>.html`, so the Worker only
// sees requests the asset layer missed (unknown ids or a different casing);
// resolve the casing the way the old SSR route did.
async function postAsset(request: Request, id: string): Promise<Response | undefined> {
  try {
    const { env } = (await import(/* @vite-ignore */ "cloudflare:workers")) as {
      env: { ASSETS?: { fetch(input: URL): Promise<Response> } };
    };
    const response = await env.ASSETS?.fetch(new URL(`/posts/${id}`, request.url));
    return response?.status === 200 ? response : undefined;
  } catch {
    return undefined; // `astro dev` has no cloudflare:workers module and 404s off-manifest casings anyway.
  }
}

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    return next();
  }
  const pathname = context.url.pathname;
  const path = pathname.replace(/\/+$/, "") || "/";
  if (MD_PAGES.has(path) && prefersMarkdown(context.request.headers.get("Accept"))) {
    return next(`${path}.md`);
  }
  if (POST_PATH.test(pathname)) {
    const id = pathname.slice("/posts/".length);
    const entry = findPostEntry(await getCollection("posts"), id);
    if (entry && entry.id !== id) {
      const asset = await postAsset(context.request, entry.id);
      if (asset) return asset;
    }
  }
  return next();
});
