import { type CollectionEntry, getCollection } from "astro:content";
import type { ImageMetadata } from "astro";
import { readEstimate } from "./readEstimate.ts";

export interface Post {
  id: string;
  title: string;
  date: Date;
  author: string;
  href: string;
  tags: string[];
  hero?: ImageMetadata;
  heroAlt?: string;
  summary: string;
  readEstimate: number;
}

export function toPost(entry: CollectionEntry<"posts">): Post {
  return {
    id: entry.id,
    title: entry.data.title,
    date: entry.data.date,
    author: entry.data.author,
    href: `/posts/${entry.id}`,
    tags: entry.data.tags,
    hero: entry.data.hero,
    heroAlt: entry.data.heroAlt,
    summary: entry.data.summary,
    readEstimate: entry.data.readEstimate ?? readEstimate(entry.body ?? ""),
  };
}
export function findPostEntry(
  entries: CollectionEntry<"posts">[],
  id: string | undefined,
): CollectionEntry<"posts"> | undefined {
  return entries.find((entry) => entry.id.toLowerCase() === (id ?? "").toLowerCase());
}

export async function allPosts(): Promise<Post[]> {
  return (await getCollection("posts"))
    .map(toPost)
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function recentPosts(list: Post[], excludeId?: string): Post[] {
  return list.filter((post) => post.id !== excludeId).slice(0, 3);
}
