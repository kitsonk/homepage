import type { APIRoute } from "astro";
import { allPosts } from "@/utils/posts.ts";

export const GET: APIRoute = async () => {
  const posts = await allPosts();
  const postItems = posts
    .map((post) => {
      const link = `- [${post.title}](https://kitsonkelly.com/posts/${post.id}.md)`;
      return post.summary ? `${link}: ${post.summary}` : link;
    })
    .join("\n");
  const text = `# 7 foot tall cactus

> The homepage of Kitson P. Kelly.

## Pages

- [Home](https://kitsonkelly.com/index.md): The homepage of Kitson P. Kelly.
- [About](https://kitsonkelly.com/about.md): Hi, I'm Kit. I am a husband. I am a father. I am a technologist. I have lots of opinions. I work on M&A due diligence.
- [Blog](https://kitsonkelly.com/blog.md): Long form rantings from a recovering 7 foot tall cactus.
- [Contact](https://kitsonkelly.com/contact.md): Contact information for Kitson Kelly
- [Curriculum Vitae — Resumé](https://kitsonkelly.com/resume-cv.md): Details about the professional work and accomplishments of Kitson P. Kelly.

## Posts

${postItems}
`;
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "max-age=0, must-revalidate",
    },
  });
};
