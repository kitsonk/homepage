import { defineCollection } from "astro:content";
import { glob, type Loader } from "astro/loaders";
import { z } from "astro/zod";
import { readEstimate } from "../utils/readEstimate.ts";

// The glob loader's generateId slugifies (lowercases) paths via github-slugger; the site's
// URLs and RSS guids preserve filename case, so derive ids exactly as buildPosts() did.
function withReadEstimate(base: Loader): Loader {
  return {
    ...base,
    name: `${base.name}+read-estimate`,
    async load(ctx) {
      await base.load(ctx);
      for (const id of ctx.store.keys()) {
        const entry = ctx.store.get(id);
        if (!entry) continue;
        // Scoped store.set() no-ops when the digest is unchanged, so the
        // augmented data would never persist; delete first to force the write.
        ctx.store.delete(id);
        ctx.store.set({
          ...entry,
          data: { ...entry.data, readEstimate: readEstimate(entry.body ?? "") },
        });
      }
    },
  };
}

const posts = defineCollection({
  loader: withReadEstimate(
    glob({
      base: "./posts",
      pattern: "**/*.md",
      generateId: ({ entry }) => entry.replace(/\.md$/, "").replace(/\/index$/, ""),
    }),
  ),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        date: z.coerce.date(),
        author: z.string().min(1),
        tags: z.array(z.string()).default([]),
        hero: image().optional(),
        heroAlt: z.string().optional(),
        summary: z.string().optional(),
        description: z.string().optional(),
        readEstimate: z.number().optional(),
      })
      .transform(({ summary, description, ...rest }) => ({
        ...rest,
        summary: summary ?? description ?? "",
      })),
});

export const collections = { posts };
