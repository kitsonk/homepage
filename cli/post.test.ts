import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { frontmatter, localIso, parseTags, scaffoldPost, slugify } from "./post.ts";

test("slugify - lowercases and hyphenates titles", () => {
  expect(slugify("HTTP Speed!")).toBe("http-speed");
});

test("slugify - throws when no slug can be derived", () => {
  expect(() => slugify("  ")).toThrow("Cannot derive a slug from that title; pass --slug");
});

test("parseTags - trims and drops empty tags", () => {
  expect(parseTags("deno, work ,, ")).toEqual(["deno", "work"]);
});

test("localIso - formats local time with offset and seconds precision", () => {
  const date = new Date("2026-12-23T09:30:00+10:00");
  const iso = localIso(date);
  expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  expect(new Date(iso).getTime()).toBe(Math.floor(date.getTime() / 1000) * 1000);
});

test("frontmatter - emits minimal keys and JSON-quotes the title", () => {
  const text = frontmatter({
    title: 'A: "quoted" #title',
    slug: "s",
    date: "2026-12-23T09:00:00+10:00",
    author: "kitsonk",
    tags: [],
  });
  expect(text).toBe(
    [
      "---",
      'title: "A: \\"quoted\\" #title"',
      "date: 2026-12-23T09:00:00+10:00",
      'author: "kitsonk"',
      "---",
      "",
    ].join("\n"),
  );
});

test("frontmatter - orders hero, summary and tags before author", () => {
  const text = frontmatter({
    title: "Full",
    slug: "full",
    date: "2026-12-23T09:00:00+10:00",
    author: "kitsonk",
    tags: ["one", "two"],
    summary: "A summary",
    heroFile: "hero.webp",
    heroAlt: "Alt text",
  });
  expect(text).toBe(
    [
      "---",
      'title: "Full"',
      "date: 2026-12-23T09:00:00+10:00",
      "hero: ./hero.webp",
      'heroAlt: "Alt text"',
      'summary: "A summary"',
      "tags:",
      '  - "one"',
      '  - "two"',
      'author: "kitsonk"',
      "---",
      "",
    ].join("\n"),
  );
});

test("scaffoldPost - creates index.md and copies the hero", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "homepage-posts-"));
  try {
    const heroSource = path.join(root, "Kit.JPG");
    await writeFile(heroSource, "fake-jpg");
    const postsDir = path.join(root, "posts");
    const dir = await scaffoldPost(
      {
        title: "Scaffold Smoke",
        slug: "scaffold-smoke",
        date: "2026-12-23T09:00:00+10:00",
        author: "kitsonk",
        tags: ["smoke"],
        heroFile: "hero.jpg",
        heroAlt: "Kit",
      },
      heroSource,
      postsDir,
    );
    expect(dir).toBe(path.join(postsDir, "scaffold-smoke"));
    expect(await readFile(path.join(dir, "index.md"), "utf8")).toContain("hero: ./hero.jpg");
    expect(await readFile(path.join(dir, "hero.jpg"), "utf8")).toBe("fake-jpg");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("scaffoldPost - refuses an existing slug and leaves it unchanged", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "homepage-posts-"));
  try {
    const postsDir = path.join(root, "posts");
    const post = {
      title: "Original",
      slug: "dupe",
      date: "2026-12-23T09:00:00+10:00",
      author: "kitsonk",
      tags: [],
    };
    const dir = await scaffoldPost(post, undefined, postsDir);
    const before = await readFile(path.join(dir, "index.md"), "utf8");
    await expect(scaffoldPost({ ...post, title: "Changed" }, undefined, postsDir)).rejects.toThrow(
      "posts/dupe already exists",
    );
    expect(await readFile(path.join(dir, "index.md"), "utf8")).toBe(before);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("scaffoldPost - rejects an unsupported hero extension and creates nothing", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "homepage-posts-"));
  try {
    const postsDir = path.join(root, "posts");
    await expect(
      scaffoldPost(
        {
          title: "Bad",
          slug: "bad",
          date: "2026-12-23T09:00:00+10:00",
          author: "kitsonk",
          tags: [],
          heroFile: "hero.md",
          heroAlt: "Bad",
        },
        path.join(root, "hero.md"),
        postsDir,
      ),
    ).rejects.toThrow("Unsupported hero image type: .md");
    expect(existsSync(postsDir)).toBe(false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
