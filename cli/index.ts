import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import {
  command,
  description,
  multiple,
  name,
  option,
  parse,
  printErrors,
  printHelp,
  route,
  schema,
} from "@bomb.sh/router";
import { cancel, intro, isCancel, outro, text } from "@clack/prompts";
import * as v from "valibot";
import { localIso, type NewPost, parseTags, scaffoldPost, slugify } from "./post.ts";

const DATE_MESSAGE = "expected a date such as 2026-12-23T09:00:00+10:00";

// Router tries the numeric candidate first and keeps its issues, so reject
// non-strings with the date message instead of valibot's type error.
const dateSchema = v.optional(
  v.pipe(
    v.unknown(),
    v.check((value) => typeof value === "string", DATE_MESSAGE),
    v.string(),
    v.regex(/^\d{4}-\d{2}-\d{2}([T ].*)?$/, DATE_MESSAGE),
    v.check((value) => !Number.isNaN(Date.parse(value)), DATE_MESSAGE),
  ),
);

const app = route(
  name("homepage"),
  description("Scaffold and manage content for kitsonkelly.com."),
  route(
    name("post"),
    description("Work with blog posts."),
    command(
      name("new"),
      description("Scaffold a new post at posts/<slug>/index.md."),
      option(
        name("title"),
        description("Post title (required)."),
        schema(v.optional(v.pipe(v.string(), v.minLength(1, "a title is required")))),
      ),
      option(
        name("slug"),
        description("URL slug; defaults to a kebab-case form of the title."),
        schema(
          v.optional(
            v.pipe(
              v.string(),
              v.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase letters, digits and hyphens"),
            ),
          ),
        ),
      ),
      option(
        name("date"),
        description("Publish date, e.g. 2026-12-23T09:00:00+10:00; defaults to now."),
        schema(dateSchema),
      ),
      option(
        name("author"),
        description("Author key from config.json; defaults to kitsonk."),
        schema(v.optional(v.string())),
      ),
      option(
        name("tag"),
        multiple(),
        description("Tag; repeat the flag for several."),
        schema(v.optional(v.array(v.string()), [])),
      ),
      option(
        name("summary"),
        description("One-paragraph summary; also the page meta description."),
        schema(v.optional(v.string())),
      ),
      option(
        name("hero"),
        description("Path to a hero image to copy into the post directory."),
        schema(v.optional(v.string())),
      ),
      option(
        name("heroAlt"),
        description("Alt text for the hero image (required with --hero)."),
        schema(v.optional(v.string())),
      ),
    ),
  ),
);

interface NewPostFlags {
  title?: string;
  slug?: string;
  date?: string;
  author?: string;
  tag: string[];
  summary?: string;
  hero?: string;
  heroAlt?: string;
}

async function ask(
  message: string,
  validate?: (value: string | undefined) => string | undefined,
): Promise<string> {
  const answer = await text({ message, validate });
  if (isCancel(answer)) {
    cancel("Cancelled — nothing written");
    process.exit(0);
  }
  return answer;
}

async function createPost(model: NewPostFlags) {
  const interactive = process.stdin.isTTY === true;
  if (interactive) intro("Scaffolding a new post");

  let title = model.title?.trim();
  if (!title) {
    if (model.title === undefined && interactive) {
      title = (
        await ask("Post title?", (value) => (value?.trim() ? undefined : "A title is required"))
      ).trim();
    } else {
      throw new Error("A title is required; pass --title");
    }
  }

  let summary = model.summary;
  if (summary === undefined && interactive) {
    summary = await ask("Summary? (optional)");
  }

  let tags = model.tag;
  if (tags.length === 0 && interactive) {
    tags = parseTags(await ask("Tags? (comma separated, optional)"));
  }

  let heroPath = model.hero;
  if (heroPath === undefined && interactive) {
    heroPath = (await ask("Hero image path? (optional)")).trim();
  }
  if (heroPath === "") heroPath = undefined;

  let heroAlt = model.heroAlt?.trim();
  if (heroPath && !heroAlt && model.heroAlt === undefined && interactive) {
    heroAlt = (
      await ask("Hero alt text?", (value) =>
        value?.trim() ? undefined : "Alt text is required for the hero image",
      )
    ).trim();
  }
  if (!heroPath) heroAlt = undefined;

  const slug = model.slug ?? slugify(title);
  const date = model.date ?? localIso(new Date());

  const config = JSON.parse(await readFile(path.join(process.cwd(), "config.json"), "utf8")) as {
    authors?: Record<string, unknown>;
  };
  const authorKeys = Object.keys(config.authors ?? {});
  const author = model.author ?? (authorKeys.includes("kitsonk") ? "kitsonk" : authorKeys[0]);
  if (!author || !authorKeys.includes(author)) {
    throw new Error(
      `Unknown author ${JSON.stringify(author)}; expected one of: ${authorKeys.join(", ")}`,
    );
  }

  const post: NewPost = {
    title,
    slug,
    date,
    author,
    tags,
    summary,
    heroFile: heroPath ? `hero${path.extname(heroPath).toLowerCase()}` : undefined,
    heroAlt: heroPath ? heroAlt : undefined,
  };
  await scaffoldPost(post, heroPath, path.join(process.cwd(), "posts"));
  outro(`Created posts/${slug}/index.md`);
}

async function main() {
  const argv = process.argv.slice(2);
  const result = parse(app, { argv });

  if (!result.ok) {
    if (
      result.code === "method-not-allowed" &&
      result.method === "execute" &&
      result.allowed.includes("help")
    ) {
      const help = parse(app, { argv: [...argv, "--help"] });
      if (help.ok && help.method === "help") {
        console.log(printHelp(help));
        return;
      }
    }
    console.error(printErrors(result));
    process.exitCode = 1;
    return;
  }

  if (result.method === "help") {
    console.log(printHelp(result));
    return;
  }

  if (result.route === "/post/new") {
    try {
      await createPost(result.model);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  }
}

await main();
