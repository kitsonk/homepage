import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { findPostEntry, toPost } from "@/utils/posts.ts";
import { buildFrontmatter, markdownResponse } from "../../lib/markdown.ts";

export const GET: APIRoute = async ({ params }) => {
  const entries = await getCollection("posts");
  const entry = findPostEntry(entries, params.id);
  if (!entry) {
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const post = toPost(entry);
  const canonical = `https://kitsonkelly.com${post.href}`;
  const body =
    buildFrontmatter({
      title: post.title,
      date: post.date.toISOString(),
      author: post.author,
      tags: post.tags,
      summary: post.summary,
      canonical,
    }) + (entry.body ?? "");
  return markdownResponse(body, canonical);
};
