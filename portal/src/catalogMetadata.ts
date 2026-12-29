import type { CatalogItem, CategoryId } from "./content.ts";

function frontMatter(content: string) {
  const match = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) return { metadata: "", body: content };
  return { metadata: match[1], body: match[2] };
}

function metadataValue(metadata: string, key: string) {
  return (
    metadata
      .match(new RegExp(`^${key}:\\s*(.*)$`, "m"))?.[1]
      ?.trim()
      .replace(/^['"]|['"]$/g, "") ?? ""
  );
}

function openingDescription(body: string) {
  const introduction = body
    .split(/\r?\n\s*\r?\n/)
    .map((block) =>
      block
        .replace(/^#{1,6}\s+.*$/gm, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .find(
      (block) =>
        block &&
        !block.startsWith("```") &&
        !block.startsWith("|") &&
        !block.startsWith("<"),
    );
  if (!introduction) return "";
  return introduction.length > 150
    ? `${introduction.slice(0, 147).trimEnd()}…`
    : introduction;
}

function titleFrom(content: string, path: string) {
  const body = frontMatter(content).body;
  const heading = body.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (heading) return heading.replace(/^Spec:\s*/i, "");
  return (
    path.split("/").at(-1)?.replace(/\.md$/i, "").replace(/[-_]/g, " ") ?? path
  );
}

function titleFromPath(category: CategoryId, path: string) {
  const pieces = path.split("/");
  const name =
    category === "skills"
      ? pieces.at(-2)
      : pieces.at(-1)?.replace(/\.md$/i, "");
  const title =
    name
      ?.replace(/[-_]/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? path;
  return title.replace(/\bAi\b/g, "AI").replace(/\bPr\b/g, "PR");
}

const categoryDescriptions: Record<CategoryId, string> = {
  skills: "A reusable workflow for AI-assisted engineering.",
  agents: "A focused role for specialized work.",
  rules: "Stable guidance for how work gets done.",
  templates: "A starting point for a recurring artifact.",
  "project-instructions": "A preset for long-running workspace context.",
};

export function describeMarkdown(content: string, item: Pick<CatalogItem, "category" | "path">) {
  const { metadata, body } = frontMatter(content);
  const title =
    item.category === "skills"
      ? titleFromPath(item.category, item.path)
      : titleFrom(body, item.path);
  const description =
    metadataValue(metadata, "description") ||
    body.match(/^>\s*(.+)$/m)?.[1]?.trim() ||
    openingDescription(body) ||
    categoryDescriptions[item.category];
  return { title, description };
}
