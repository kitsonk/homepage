import type { ImageMetadata } from "astro";
import kpk512 from "../assets/images/kpk_512.jpeg";

/** Author avatars keyed by the `author` value in post front-matter. */
export const avatars: Record<string, ImageMetadata> = { kitsonk: kpk512 };
