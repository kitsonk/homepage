import { expect, test } from "vitest";
import { buildRss } from "./rss.ts";

test("buildRss - escapes text and emits a valid pubDate", () => {
  const xml = buildRss([
    {
      id: "x",
      title: `A & B <C> "D" 'E'`,
      date: "2024-03-11T02:00:00.000Z",
      author: "kitsonk",
      href: "/posts/x",
      tags: ["a&b", "<tag>"],
      hero: { src: "/_astro/hero.webp" },
      summary: "Summary & <more>",
      readEstimate: 3,
    },
  ]);
  expect(xml).toContain("<title>A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;</title>");
  expect(xml).toContain("<description>Summary &amp; &lt;more&gt;</description>");
  expect(xml).toContain("<category>a&amp;b</category>");
  expect(xml).toContain("<category>&lt;tag&gt;</category>");
  expect(xml).not.toContain("<C>");
  expect(xml).toContain("<pubDate>Mon, 11 Mar 2024 02:00:00 GMT</pubDate>");
  expect(xml).toContain(
    '<media:content medium="image" url="https://kitsonkelly.com/_astro/hero.webp"></media:content>',
  );
});

test("buildRss - omits media:content when a post has no hero", () => {
  const xml = buildRss([
    {
      id: "x",
      title: "No hero",
      date: "2024-03-11T02:00:00.000Z",
      author: "kitsonk",
      href: "/posts/x",
      summary: "Summary",
      readEstimate: 2,
    },
  ]);
  expect(xml).not.toContain("<media:content");
});
