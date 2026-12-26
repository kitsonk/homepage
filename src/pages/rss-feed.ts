import type { APIRoute } from "astro";
import { allPosts } from "@/utils/posts.ts";
import { buildRss } from "../lib/rss.ts";

export const GET: APIRoute = async () =>
  new Response(buildRss((await allPosts()).map((p) => ({ ...p, date: p.date.toISOString() }))), {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
