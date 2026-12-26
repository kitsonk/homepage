import type { APIRoute } from "astro";
import { allPosts } from "@/utils/posts.ts";
import { buildFrontmatter, markdownResponse } from "../lib/markdown.ts";

export const GET: APIRoute = async () => {
  const posts = await allPosts();
  const items = posts
    .map((post) => {
      const link = `- [${post.title}](https://kitsonkelly.com/posts/${post.id}.md) (${post.date.toISOString().slice(0, 10)})`;
      return post.summary ? `${link}: ${post.summary}` : link;
    })
    .join("\n");
  const body = `${buildFrontmatter({
    title: "Blog | 7 foot tall cactus",
    description: "Long form rantings from a recovering 7 foot tall cactus.",
    canonical: "https://kitsonkelly.com/blog",
  })}# Blog

Long form rantings from a recovering 7 foot tall cactus.

## Posts

${items}
`;
  return markdownResponse(body, "https://kitsonkelly.com/blog");
};
