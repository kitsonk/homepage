import type { APIRoute } from "astro";
import body from "../../pages-md/about.md?raw";
import { markdownResponse } from "../lib/markdown.ts";

export const GET: APIRoute = () => markdownResponse(body, "https://kitsonkelly.com/about");
