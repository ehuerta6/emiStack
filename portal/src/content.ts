import profilesData from "../../setup/profiles.json";

export type CategoryId =
  "skills" | "agents" | "rules" | "templates" | "project-instructions";

export type CatalogItem = {
  id: string;
  category: CategoryId;
  title: string;
  description: string;
  path: string;
  skillSlug?: string;
};

type RawModule = { default: string };

type CatalogModule = Pick<CatalogItem, "title" | "description"> & {
  load: () => Promise<string>;
};

// Vite generates searchable summaries without including full documents on startup.
const markdownFiles = import.meta.glob<CatalogModule>(
  [
    "../../skills/*/SKILL.md",
    "../../agents/*.md",
    "../../rules/*.md",
    "../../templates/*.md",
    "../../project-instructions/*.md",
  ],
  { query: "?summary", import: "default", eager: true },
);

const guidesModule = import.meta.glob<RawModule>(
  ["../../README.md", "../../WORKFLOWS.md", "../../AGENTS.md"],
  { query: "?raw" },
);

const categoryTitles: Record<CategoryId, string> = {
  skills: "Skills",
  agents: "Agents",
  rules: "Rules",
  templates: "Templates",
  "project-instructions": "Project Instructions",
};

function categoryAndPath(
  fileKey: string,
): { category: CategoryId; path: string } | undefined {
  const match = fileKey.match(
    /^\.\.\/\.\.\/(skills|agents|rules|templates|project-instructions)\/(.+\.md)$/,
  );
  if (!match) return undefined;
  const [, category, relativePath] = match;
  if (category === "skills" && !relativePath.endsWith("/SKILL.md"))
    return undefined;
  return {
    category: category as CategoryId,
    path: `${category}/${relativePath}`,
  };
}

const categoryOrder: Record<CategoryId, number> = {
  skills: 0,
  agents: 1,
  rules: 2,
  "project-instructions": 3,
  templates: 4,
};

export const catalog: CatalogItem[] = Object.entries(markdownFiles)
  .flatMap(([fileKey, { title, description }]) => {
    const canonical = categoryAndPath(fileKey);
    if (!canonical) return [];
    const id = canonical.path.replace(/\.md$/i, "");
    const skillSlug =
      canonical.category === "skills"
        ? canonical.path.split("/")[1]
        : undefined;
    return [{ id, ...canonical, title, description, skillSlug }];
  })
  .sort(
    (a, b) =>
      categoryOrder[a.category] - categoryOrder[b.category] ||
      a.title.localeCompare(b.title),
  );

export async function loadMarkdown(item: CatalogItem) {
  const content = markdownFiles[`../../${item.path}`];
  if (!content) throw new Error(`Could not load canonical file: ${item.path}`);
  return content.load();
}

export type GuidePath =
  | "README.md"
  | "WORKFLOWS.md"
  | "AGENTS.md";

export async function loadGuide(path: GuidePath) {
  const file = guidesModule[`../../${path}`];
  if (!file) throw new Error(`Could not load canonical file: ${path}`);
  return (await file()).default;
}

export const categoryCounts = Object.fromEntries(
  Object.keys(categoryTitles).map((id) => [
    id,
    catalog.filter((item) => item.category === id).length,
  ]),
) as Record<CategoryId, number>;

export const skillProfiles = profilesData.profiles as Record<
  string,
  { description: string; skills: string[] }
>;
export const toolkitRepoSlug = profilesData.repository;

export { categoryTitles };
