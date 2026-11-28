import { extract } from "@std/front-matter/any";
import { readdir, readFile } from "node:fs/promises";
import { readEstimate } from "./readEstimate.ts";
import postsJson from "../posts.json" with { type: "json" };

export interface Post {
  id: string;
  title: string;
  date: Date;
  author: string;
  href: string;
  tags: string[];
  hero: { src: string; alt?: string };
  summary: string;
  readEstimate: number;
  isDir: boolean;
}

export interface FrontMatter extends Record<string, unknown> {
  title: string;
  description?: string;
  date: Date;
  hero?: string | { src: string; alt?: string };
  images?: string[];
  summary?: string;
  tags: string[];
  author: string;
}

export const posts: Post[] = postsJson.map(({ date, ...rest }) => ({
  date: new Date(date),
  ...rest,
}));

export function recentPosts(list: Post[], excludeId?: string): Post[] {
  return list.filter((post) => post.id !== excludeId).slice(0, 3);
}

export async function buildPosts(): Promise<Post[]> {
  const files = await readdir("./posts", { withFileTypes: true });
  const promises: Promise<Post>[] = [];
  for (const file of files) {
    if (file.isDirectory()) {
      promises.push(getPost(file.name, true));
    } else if (file.name.endsWith(".md")) {
      promises.push(getPost(file.name.replace(".md", "")));
    }
  }
  const posts = await Promise.all(promises);
  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}

async function getPost(id: string, isDir = false): Promise<Post> {
  const path = isDir ? `./posts/${id}/index.md` : `./posts/${id}.md`;
  const str = await readFile(path, "utf8");
  const {
    attrs: { title, description, date, author, hero = "", tags = [], summary },
    body: content,
  } = extract<FrontMatter>(str);
  if (typeof title !== "string" || title === "") throw new Error(`Post "${id}": missing/invalid title`);
  if (typeof author !== "string" || author === "") throw new Error(`Post "${id}": missing/invalid author`);
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) throw new Error(`Post "${id}": missing/invalid date`);
  if (!Array.isArray(tags)) throw new Error(`Post "${id}": invalid tags`);
  if (typeof hero !== "string" && (typeof hero !== "object" || hero === null || typeof hero.src !== "string")) {
    throw new Error(`Post "${id}": invalid hero`);
  }
  return {
    id,
    title,
    date: parsedDate,
    author,
    hero: typeof hero === "string" ? { src: hero } : hero,
    href: `/posts/${id}`,
    tags,
    summary: summary ?? description ?? "",
    readEstimate: readEstimate(content),
    isDir,
  };
}
