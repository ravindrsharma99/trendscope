import { createHash } from "crypto";

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function trendSlug(keyword: string, locationPath: string): string {
  const base = slugify(keyword) || "trend";
  const scope = locationPath === "world" ? "world" : locationPath.split("/").at(-1);
  const scopeSlug = slugify(scope || "world");
  return `${base}-${scopeSlug}`;
}

export function stableHash(input: string): string {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

export function contentHash(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}
