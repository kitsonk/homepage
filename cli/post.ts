import { existsSync } from "node:fs";
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export interface NewPost {
  title: string;
  slug: string;
  date: string;
  author: string;
  tags: string[];
  summary?: string;
  heroFile?: string;
  heroAlt?: string;
}

const HERO_TYPES = [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"];

export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) {
    throw new Error("Cannot derive a slug from that title; pass --slug");
  }
  return slug;
}

export function parseTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function localIso(date: Date): string {
  const off = -date.getTimezoneOffset();
  const sign = off < 0 ? "-" : "+";
  const pad = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(off / 60)}:${pad(off % 60)}`;
}

export function frontmatter(post: NewPost): string {
  const lines = ["---", `title: ${JSON.stringify(post.title)}`, `date: ${post.date}`];
  if (post.heroFile) {
    lines.push(`hero: ./${post.heroFile}`);
    if (post.heroAlt) {
      lines.push(`heroAlt: ${JSON.stringify(post.heroAlt)}`);
    }
  }
  if (post.summary) {
    lines.push(`summary: ${JSON.stringify(post.summary)}`);
  }
  if (post.tags.length > 0) {
    lines.push("tags:", ...post.tags.map((tag) => `  - ${JSON.stringify(tag)}`));
  }
  lines.push(`author: ${JSON.stringify(post.author)}`, "---", "");
  return lines.join("\n");
}

export async function scaffoldPost(
  post: NewPost,
  heroSource: string | undefined,
  postsDir: string,
): Promise<string> {
  const dir = path.join(postsDir, post.slug);
  if (existsSync(dir) || existsSync(path.join(postsDir, `${post.slug}.md`))) {
    throw new Error(`posts/${post.slug} already exists`);
  }
  if (heroSource) {
    const ext = path.extname(heroSource).toLowerCase();
    if (!HERO_TYPES.includes(ext)) {
      throw new Error(
        `Unsupported hero image type: ${ext} (use png, jpg, jpeg, webp, avif or gif)`,
      );
    }
    const info = await stat(heroSource).catch(() => undefined);
    if (!info?.isFile()) {
      throw new Error(`Hero image not found: ${heroSource}`);
    }
    if (!post.heroAlt) {
      throw new Error("Alt text is required for the hero image; pass --hero-alt");
    }
  }
  await mkdir(dir, { recursive: true });
  if (heroSource && post.heroFile) {
    const dest = path.join(dir, post.heroFile);
    if (path.resolve(heroSource) !== path.resolve(dest)) {
      await copyFile(heroSource, dest);
    }
  }
  await writeFile(path.join(dir, "index.md"), frontmatter(post), "utf8");
  return dir;
}
