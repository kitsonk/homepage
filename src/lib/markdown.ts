export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  let qMarkdown: number | undefined;
  let qHtml = 0;
  for (const entry of accept.split(",")) {
    const parts = entry.split(";");
    const type = parts[0]?.trim().toLowerCase() ?? "";
    let q = 1;
    for (const param of parts.slice(1)) {
      const [k, v] = param.split("=");
      if (k?.trim().toLowerCase() === "q") {
        const raw = v?.trim();
        const parsed = raw === "" ? Number.NaN : Number(raw);
        q = Number.isNaN(parsed) ? 1 : parsed;
        break;
      }
    }
    if (type === "text/markdown") {
      if (qMarkdown === undefined) qMarkdown = q;
    } else if (type === "text/html" || type === "application/xhtml+xml") {
      if (q > qHtml) qHtml = q;
    }
  }
  return qMarkdown !== undefined && qMarkdown > 0 && qMarkdown >= qHtml;
}

export function buildFrontmatter(fields: Record<string, string | string[] | undefined>): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    lines.push(
      Array.isArray(value)
        ? `${key}: [${value.map((v) => JSON.stringify(v)).join(", ")}]`
        : `${key}: ${JSON.stringify(value)}`,
    );
  }
  return `---\n${lines.join("\n")}${lines.length ? "\n" : ""}---\n\n`;
}

export function markdownResponse(body: string, canonical: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${canonical}>; rel="canonical"`,
      Vary: "Accept",
      "Cache-Control": "max-age=0, must-revalidate",
    },
  });
}
