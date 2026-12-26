import { expect, test } from "vitest";
import { buildFrontmatter, markdownResponse, prefersMarkdown } from "./markdown.ts";

test("prefersMarkdown - browser Accept returns false", () => {
  expect(prefersMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBe(
    false,
  );
});

test("prefersMarkdown - wildcards return false", () => {
  expect(prefersMarkdown("*/*")).toBe(false);
  expect(prefersMarkdown("text/*")).toBe(false);
});

test("prefersMarkdown - null returns false", () => {
  expect(prefersMarkdown(null)).toBe(false);
});

test("prefersMarkdown - text/markdown returns true", () => {
  expect(prefersMarkdown("text/markdown")).toBe(true);
});

test("prefersMarkdown - html ranked higher returns false", () => {
  expect(prefersMarkdown("text/html;q=0.9,text/markdown;q=0.8")).toBe(false);
});

test("prefersMarkdown - tie goes to markdown", () => {
  expect(prefersMarkdown("text/markdown;q=0.5,text/html;q=0.5")).toBe(true);
});

test("prefersMarkdown - q=0 returns false", () => {
  expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
});

test("prefersMarkdown - empty q counts as 1", () => {
  expect(prefersMarkdown("text/markdown;q=")).toBe(true);
});

test("buildFrontmatter - quotes strings containing colon-space", () => {
  expect(buildFrontmatter({ title: "Dojo 2.0: a thing" })).toBe(
    '---\ntitle: "Dojo 2.0: a thing"\n---\n\n',
  );
});

test("buildFrontmatter - emits arrays as flow sequences", () => {
  expect(buildFrontmatter({ tags: ["a", "b"] })).toBe('---\ntags: ["a", "b"]\n---\n\n');
});

test("buildFrontmatter - skips undefined entries", () => {
  expect(buildFrontmatter({ title: "Hi", extra: undefined })).toBe('---\ntitle: "Hi"\n---\n\n');
});

test("buildFrontmatter - ends with closing delimiter and blank line", () => {
  expect(buildFrontmatter({})).toBe("---\n---\n\n");
  expect(buildFrontmatter({ title: "Hi" }).endsWith("---\n\n")).toBe(true);
});

test("markdownResponse - sets expected headers", () => {
  const res = markdownResponse("# Hi", "https://kitsonkelly.com/about");
  expect(res.status).toBe(200);
  expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  expect(res.headers.get("Link")).toBe('<https://kitsonkelly.com/about>; rel="canonical"');
  expect(res.headers.get("Vary")).toBe("Accept");
  expect(res.headers.get("Cache-Control")).toBe("max-age=0, must-revalidate");
});
