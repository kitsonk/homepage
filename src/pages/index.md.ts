import type { APIRoute } from "astro";
import { allPosts, recentPosts } from "@/utils/posts.ts";
import { buildFrontmatter, markdownResponse } from "../lib/markdown.ts";

export const GET: APIRoute = async () => {
  const posts = await allPosts();
  const items = recentPosts(posts)
    .map((post) => {
      const link = `- [${post.title}](https://kitsonkelly.com/posts/${post.id}.md) (${post.date.toISOString().slice(0, 10)})`;
      return post.summary ? `${link}: ${post.summary}` : link;
    })
    .join("\n");
  const body = `${buildFrontmatter({
    title: "7 foot tall cactus",
    description: "The homepage of Kitson P. Kelly.",
    canonical: "https://kitsonkelly.com/",
  })}# 7 foot tall cactus

Hi, I'm Kit.

I am a husband. I am a father. I am a technologist. I have lots of opinions. I am a CPTO.

See my [resumé / cv](https://kitsonkelly.com/resume-cv.md).

## Blog

My latest ramblings, about the things that interest me.

${items}

See [all posts](https://kitsonkelly.com/blog.md).

## Projects

Open source projects that I created or had a significant role in developing.

- [Deno](https://deno.land/): A former core team member, having worked on Deno for four and half years. Mainly focused on the TypeScript integration, the language server, and other DX features.
- [kview](https://kview.deno.dev/): A [Deno KV](https://deno.com/kv) viewer, editor, and other tooling to make it easy to manage KV stores.
- [tswhy?](https://tswhy.deno.dev/): A community effort to enrich TypeScript diagnostics, providing documentation of what can cause the diagnostic to occur and common fixes or workarounds.
- [oak](https://oakserver.org/): The most popular server middleware framework for Deno. Adapting a lot of concepts from Express or koa.
- [nocuous](https://nocuous.deno.dev/): Static code toxicity analysis for JavaScript and TypeScript, based on Erik Dörnenburg's concepts described in [How toxic is your code?](https://erik.doernenburg.com/2008/11/how-toxic-is-your-code/)
- [Dojo](https://dojo.io): Former project lead, taking the "legacy" Dojo Toolkit and re-inventing it as a modern JavaScript/TypeScript web application framework.
- [entente](https://github.com/h-o-t/entente): A convention testing framework for JavaScript/TypeScript.
- [Fresh Charts](https://fresh-charts.deno.dev/): Server side rendering for [Chart.js](https://www.chartjs.org/), intended for use with [Fresh](https://fresh.deno.dev/).
`;
  return markdownResponse(body, "https://kitsonkelly.com/");
};
