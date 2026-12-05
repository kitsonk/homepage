import { defineMiddleware } from "astro:middleware";
import { prefersMarkdown } from "./lib/markdown.ts";

const MD_PAGES = new Set(["/", "/about", "/blog", "/contact", "/resume-cv"]);
const POST_PATH = /^\/posts\/[^/]+$/;

export const onRequest = defineMiddleware((context, next) => {
  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    return next();
  }
  if (!prefersMarkdown(context.request.headers.get("Accept"))) {
    return next();
  }
  const path = context.url.pathname.replace(/\/+$/, "") || "/";
  if (path.endsWith(".md") || path.endsWith(".txt")) {
    return next();
  }
  let target: string | undefined;
  if (MD_PAGES.has(path)) {
    target = path === "/" ? "/index.md" : `${path}.md`;
  } else if (POST_PATH.test(path)) {
    target = `${path}.md`;
  }
  if (!target) {
    return next();
  }
  return next(target);
});
