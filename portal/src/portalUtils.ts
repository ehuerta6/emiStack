import type { CatalogItem, CategoryId, GuidePath } from "./content";
import type { Playbook } from "./playbooks";

export type TopSection = "overview" | "catalog" | "playbooks" | "install" | "guides";
export type TargetAgent = "codex" | "claude-code" | "cursor" | "gemini";

export type PortalRoute = {
  section: TopSection;
  category?: CategoryId | "all";
  itemPath?: string;
  playbookId?: string;
  installProfile?: string;
  guide?: GuidePath;
};

const VALID_CATEGORIES = new Set<string>([
  "all",
  "skills",
  "agents",
  "rules",
  "templates",
  "project-instructions",
]);

const VALID_GUIDES = new Set<string>(["WORKFLOWS.md", "README.md", "AGENTS.md"]);

export function parseRouteFromHash(rawHash: string): PortalRoute | null {
  const cleaned = rawHash.replace(/^#\/?/, "").trim();
  if (!cleaned) return null;

  const parts = cleaned.split("/").map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });

  const head = parts[0];
  if (head === "overview") return { section: "overview" };

  if (head === "catalog" || head === "explore") {
    if (parts[1] === "item" && parts.length >= 3) {
      return { section: "catalog", itemPath: parts.slice(2).join("/") };
    }
    if (parts[1] && VALID_CATEGORIES.has(parts[1])) {
      return { section: "catalog", category: parts[1] as CategoryId | "all" };
    }
    return { section: "catalog", category: "all" };
  }

  if (head === "playbooks") {
    return { section: "playbooks", playbookId: parts[1] || undefined };
  }

  if (head === "install") {
    return { section: "install", installProfile: parts[1] || undefined };
  }

  if (head === "guides") {
    const candidate = parts[1];
    return {
      section: "guides",
      guide:
        candidate && VALID_GUIDES.has(candidate)
          ? (candidate as GuidePath)
          : "WORKFLOWS.md",
    };
  }

  return null;
}

export function buildHashForRoute(route: PortalRoute): string {
  switch (route.section) {
    case "overview":
      return "#/overview";
    case "catalog":
      if (route.itemPath) return `#/explore/item/${route.itemPath}`;
      return route.category && route.category !== "all"
        ? `#/explore/${route.category}`
        : "#/explore";
    case "playbooks":
      return route.playbookId
        ? `#/playbooks/${encodeURIComponent(route.playbookId)}`
        : "#/playbooks";
    case "install":
      return route.installProfile
        ? `#/install/${encodeURIComponent(route.installProfile)}`
        : "#/install";
    case "guides":
      return `#/guides/${route.guide ?? "WORKFLOWS.md"}`;
  }
}

const RECENTS_STORAGE_KEY = "emistack:recents";
const MAX_RECENTS = 4;

export function loadRecentPaths(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string").slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

export function recordRecentPath(prev: string[], path: string): string[] {
  const next = [path, ...prev.filter((p) => p !== path)].slice(0, MAX_RECENTS);
  try {
    window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage failures */
  }
  return next;
}

export function estimateReadingStats(markdown: string): {
  minutes: number;
  lines: number;
} {
  const trimmed = markdown.trim();
  const lines = trimmed ? trimmed.split(/\r?\n/).length : 0;
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 220));
  return { minutes, lines };
}

export type HighlightPart = { text: string; match: boolean };

export function splitHighlightMatches(
  text: string,
  query: string,
): HighlightPart[] {
  const q = query.trim();
  if (!q || q.length < 2) return [{ text, match: false }];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      match: part.toLowerCase() === q.toLowerCase(),
    }));
}

export type CodeToken = {
  text: string;
  kind: "plain" | "comment" | "flag" | "string" | "cmd" | "key" | "placeholder";
};

export function tokenizeCodeLine(line: string): CodeToken[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
    return [{ text: line, kind: "comment" }];
  }

  const tokens: CodeToken[] = [];
  const pattern =
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|<[A-Za-z0-9_.\s/-]{2,32}>|\B--?[a-zA-Z][a-zA-Z0-9-]*|\b(?:npx|git|npm|pnpm|yarn|cd|mkdir|cp|curl|gh|codex|claude)\b|^[ \t]*[a-zA-Z0-9_-]+(?=:))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), kind: "plain" });
    }
    const val = match[0];
    let kind: CodeToken["kind"] = "plain";
    if (val.startsWith('"') || val.startsWith("'")) kind = "string";
    else if (val.startsWith("<") && val.endsWith(">")) kind = "placeholder";
    else if (val.startsWith("-")) kind = "flag";
    else if (
      /^(npx|git|npm|pnpm|yarn|cd|mkdir|cp|curl|gh|codex|claude)$/.test(val)
    )
      kind = "cmd";
    else kind = "key";

    tokens.push({ text: val, kind });
    lastIndex = match.index + val.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: "plain" });
  }
  return tokens.length ? tokens : [{ text: line, kind: "plain" }];
}

export function splitPromptPlaceholders(
  prompt: string,
): Array<{ text: string; isPlaceholder: boolean }> {
  const parts = prompt.split(/(<[A-Za-z0-9_.\s/-]{2,40}>|\[[A-Za-z0-9_.\s/-]{2,40}\])/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      isPlaceholder:
        (part.startsWith("<") && part.endsWith(">")) ||
        (part.startsWith("[") && part.endsWith("]")),
    }));
}

export function getPlaybookSkillSlugs(playbook: Playbook): string[] {
  const seen = new Set<string>();
  const slugs: string[] = [];
  for (const step of playbook.steps) {
    if (step.kind === "skill" && step.path?.startsWith("skills/")) {
      const slug = step.path.split("/")[1];
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        slugs.push(slug);
      }
    }
  }
  return slugs;
}

export function buildPlaybookCli(
  playbook: Playbook,
  repoSlug: string,
  agent: TargetAgent,
): string | null {
  const slugs = getPlaybookSkillSlugs(playbook);
  if (!slugs.length) return null;
  const flags = slugs.map((s) => `-s ${s}`).join(" ");
  return `npx skills add ${repoSlug} -g -a ${agent} ${flags} -y`;
}

export const featuredCategoryPaths: Record<CategoryId, string[]> = {
  skills: [
    "skills/grill-me/SKILL.md",
    "skills/debug-with-evidence/SKILL.md",
    "skills/review-pr/SKILL.md",
  ],
  agents: [
    "agents/pr-reviewer.md",
    "agents/security-auditor.md",
    "agents/spec-reviewer.md",
  ],
  rules: [
    "rules/engineering.md",
    "rules/github.md",
    "rules/security.md",
  ],
  "project-instructions": [
    "project-instructions/software-engineering-project.md",
    "project-instructions/project-base.md",
    "project-instructions/interview-prep.md",
  ],
  templates: [
    "templates/PLAN.md",
    "templates/ISSUE.md",
    "templates/PULL_REQUEST.md",
  ],
};

export type SkillDomainGroup = {
  id: string;
  label: string;
  items: CatalogItem[];
};

const SKILL_DOMAINS: Array<{ id: string; label: string; slugs: Set<string> }> = [
  {
    id: "delivery",
    label: "Delivery & Git",
    slugs: new Set([
      "github-flow",
      "implement-issue",
      "issue-flow",
      "to-issues",
      "review-pr",
      "handoff",
      "firebase",
      "ai-config-builder",
    ]),
  },
  {
    id: "design",
    label: "Design, Discovery & Specs",
    slugs: new Set([
      "grill-me",
      "product-grill",
      "to-spec",
      "prototype",
      "project-viability",
      "adversarial-design",
      "adversarial-discovery",
      "research-and-compare",
      "impeccable",
    ]),
  },
  {
    id: "verification",
    label: "Debugging, QA & Audits",
    slugs: new Set([
      "debug-with-evidence",
      "verify-change",
      "create-verification-skill",
      "maintain-verification-skill",
      "project-audit",
      "retro",
    ]),
  },
  {
    id: "writing",
    label: "Writing, Learning & Career",
    slugs: new Set([
      "writing-for-agents",
      "humanizer",
      "unslop",
      "teaching",
      "learning-notes",
      "resume-review",
    ]),
  },
];

export function groupSkillsByDomain(skills: CatalogItem[]): SkillDomainGroup[] {
  const assigned = new Set<string>();
  const groups: SkillDomainGroup[] = [];

  for (const domain of SKILL_DOMAINS) {
    const items = skills.filter(
      (item) => item.skillSlug && domain.slugs.has(item.skillSlug),
    );
    items.forEach((i) => assigned.add(i.id));
    if (items.length) {
      groups.push({ id: domain.id, label: domain.label, items });
    }
  }

  const remaining = skills.filter((item) => !assigned.has(item.id));
  if (remaining.length) {
    groups.push({ id: "other", label: "Other skills", items: remaining });
  }
  return groups;
}

export type ExploreChapter = {
  id: string;
  number: string;
  title: string;
  summary: string;
  category: CategoryId;
  startWithPath: string;
  startWithLabel: string;
  items: CatalogItem[];
};

type ChapterDef = {
  id: string;
  number: string;
  title: string;
  summary: string;
  category: CategoryId;
  startWithPath: string;
  startWithLabel: string;
  orderedPaths?: string[];
};

const EXPLORE_CHAPTER_DEFS: ChapterDef[] = [
  {
    id: "main-flow",
    number: "01",
    title: "The Main Flow",
    summary:
      "The idea → ship spine, in order. Grill the plan, write the spec, slice issues, build with verification, and review cleanly.",
    category: "skills",
    startWithPath: "skills/grill-me/SKILL.md",
    startWithLabel: "/grill-me",
    orderedPaths: [
      "skills/grill-me/SKILL.md",
      "skills/to-spec/SKILL.md",
      "skills/to-issues/SKILL.md",
      "skills/implement-issue/SKILL.md",
      "skills/issue-flow/SKILL.md",
      "skills/verify-change/SKILL.md",
      "skills/review-pr/SKILL.md",
      "skills/github-flow/SKILL.md",
      "skills/retro/SKILL.md",
    ],
  },
  {
    id: "shaping-discovery",
    number: "02",
    title: "Shaping & Discovery",
    summary:
      "Explore an open question, stress-test product or interface decisions, and settle ambiguity before committing code.",
    category: "skills",
    startWithPath: "skills/product-grill/SKILL.md",
    startWithLabel: "/product-grill",
    orderedPaths: [
      "skills/product-grill/SKILL.md",
      "skills/project-viability/SKILL.md",
      "skills/adversarial-discovery/SKILL.md",
      "skills/adversarial-design/SKILL.md",
      "skills/prototype/SKILL.md",
      "skills/research-and-compare/SKILL.md",
      "skills/impeccable/SKILL.md",
    ],
  },
  {
    id: "engineering-qa",
    number: "03",
    title: "Engineering, QA & Setup",
    summary:
      "Diagnose stubborn bugs from a failing repro, audit codebase health, and keep automated verification loops sharp.",
    category: "skills",
    startWithPath: "skills/debug-with-evidence/SKILL.md",
    startWithLabel: "/debug-with-evidence",
    orderedPaths: [
      "skills/debug-with-evidence/SKILL.md",
      "skills/project-audit/SKILL.md",
      "skills/create-verification-skill/SKILL.md",
      "skills/maintain-verification-skill/SKILL.md",
      "skills/ai-config-builder/SKILL.md",
      "skills/firebase/SKILL.md",
    ],
  },
  {
    id: "productivity-writing",
    number: "04",
    title: "Productivity, Writing & Career",
    summary:
      "Human-facing workflows you run across sessions—handoffs, agent docs, clean prose, structured learning, and resume reviews.",
    category: "skills",
    startWithPath: "skills/handoff/SKILL.md",
    startWithLabel: "/handoff",
    orderedPaths: [
      "skills/handoff/SKILL.md",
      "skills/writing-for-agents/SKILL.md",
      "skills/humanizer/SKILL.md",
      "skills/unslop/SKILL.md",
      "skills/teaching/SKILL.md",
      "skills/learning-notes/SKILL.md",
      "skills/resume-review/SKILL.md",
    ],
  },
  {
    id: "agents",
    number: "05",
    title: "Specialized Agents",
    summary:
      "Isolated specialist roles for high-stakes reviews, security audits, database checks, and multi-issue orchestration.",
    category: "agents",
    startWithPath: "agents/pr-reviewer.md",
    startWithLabel: "pr-reviewer.md",
    orderedPaths: [
      "agents/pr-reviewer.md",
      "agents/security-auditor.md",
      "agents/spec-reviewer.md",
      "agents/test-engineer.md",
      "agents/docs-maintainer.md",
      "agents/batch-orchestrator.md",
      "agents/supabase-database-reviewer.md",
      "agents/mentor.md",
    ],
  },
  {
    id: "rules",
    number: "06",
    title: "Rules & Guardrails",
    summary:
      "Stable constraints and quality bars that govern every session so agents don't drift or skip verification.",
    category: "rules",
    startWithPath: "rules/engineering.md",
    startWithLabel: "engineering.md",
    orderedPaths: [
      "rules/engineering.md",
      "rules/github.md",
      "rules/security.md",
      "rules/definition-of-done.md",
      "rules/ui.md",
      "rules/writing.md",
      "rules/context.md",
    ],
  },
  {
    id: "templates",
    number: "07",
    title: "Templates",
    summary:
      "Structured starting points for implementation plans, scoped issues, reviewable PRs, and session handoffs.",
    category: "templates",
    startWithPath: "templates/PLAN.md",
    startWithLabel: "PLAN.md",
    orderedPaths: [
      "templates/PLAN.md",
      "templates/ISSUE.md",
      "templates/PULL_REQUEST.md",
      "templates/HANDOFF.md",
    ],
  },
  {
    id: "project-instructions",
    number: "08",
    title: "Project Instructions",
    summary:
      "Long-running context presets you drop into a workspace so your agent starts with the right conventions on turn one.",
    category: "project-instructions",
    startWithPath: "project-instructions/software-engineering-project.md",
    startWithLabel: "software-engineering-project.md",
    orderedPaths: [
      "project-instructions/software-engineering-project.md",
      "project-instructions/project-base.md",
      "project-instructions/research-workspace.md",
      "project-instructions/interview-prep.md",
      "project-instructions/learning-coach.md",
      "project-instructions/course-companion.md",
      "project-instructions/resume-reviews.md",
      "project-instructions/TRACE.md",
    ],
  },
];

export function buildExploreChapters(items: CatalogItem[]): ExploreChapter[] {
  const byPath = new Map(items.map((item) => [item.path, item]));
  const assigned = new Set<string>();
  const chapters: ExploreChapter[] = [];

  for (const def of EXPLORE_CHAPTER_DEFS) {
    const chapterItems: CatalogItem[] = [];
    if (def.orderedPaths) {
      for (const path of def.orderedPaths) {
        const found = byPath.get(path);
        if (found) {
          chapterItems.push(found);
          assigned.add(found.path);
        }
      }
    }
    if (chapterItems.length > 0) {
      chapters.push({
        id: def.id,
        number: def.number,
        title: def.title,
        summary: def.summary,
        category: def.category,
        startWithPath: def.startWithPath,
        startWithLabel: def.startWithLabel,
        items: chapterItems,
      });
    }
  }

  const extras = items.filter((item) => !assigned.has(item.path));
  if (extras.length > 0) {
    chapters.push({
      id: "more-modules",
      number: String(chapters.length + 1).padStart(2, "0"),
      title: "Additional Modules",
      summary: "Canonical files recently added to the repository.",
      category: extras[0].category,
      startWithPath: extras[0].path,
      startWithLabel: extras[0].skillSlug ? `/${extras[0].skillSlug}` : extras[0].title,
      items: extras,
    });
  }

  return chapters;
}

export type FlowSpineStep = {
  num: string;
  slug: string;
  label: string;
  path: string;
  produces: string;
};

export const MAIN_FLOW_SPINE: readonly FlowSpineStep[] = [
  {
    num: "01",
    slug: "grill-me",
    label: "Grill",
    path: "skills/grill-me/SKILL.md",
    produces: "Explicit decision tree with ambiguities resolved",
  },
  {
    num: "02",
    slug: "to-spec",
    label: "Spec",
    path: "skills/to-spec/SKILL.md",
    produces: "Durable implementation spec without reopening settled choices",
  },
  {
    num: "03",
    slug: "to-issues",
    label: "Issues",
    path: "skills/to-issues/SKILL.md",
    produces: "Focused, dependency-ordered GitHub Issues",
  },
  {
    num: "04",
    slug: "implement-issue",
    label: "Implement",
    path: "skills/implement-issue/SKILL.md",
    produces: "Minimal complete diff scoped to one approved issue",
  },
  {
    num: "05",
    slug: "verify-change",
    label: "Verify",
    path: "skills/verify-change/SKILL.md",
    produces: "Concrete check output and real behavior evidence",
  },
  {
    num: "06",
    slug: "review-pr",
    label: "Review",
    path: "skills/review-pr/SKILL.md",
    produces: "Independent diff audit against requirements and guardrails",
  },
  {
    num: "07",
    slug: "retro",
    label: "Retro",
    path: "skills/retro/SKILL.md",
    produces: "Repo & workflow improvements fed back into the next loop",
  },
];

export function getRelatedFlowItems(
  item: CatalogItem,
  allItems: CatalogItem[],
): CatalogItem[] {
  const byPath = new Map(allItems.map((i) => [i.path, i]));
  const spineIdx = MAIN_FLOW_SPINE.findIndex((s) => s.path === item.path);
  if (spineIdx >= 0) {
    const nextSteps = MAIN_FLOW_SPINE.slice(spineIdx + 1, spineIdx + 4);
    const resolved = nextSteps
      .map((s) => byPath.get(s.path))
      .filter((x): x is CatalogItem => Boolean(x));
    if (resolved.length) return resolved;
  }
  const chapters = buildExploreChapters(allItems);
  const ch = chapters.find((c) => c.items.some((i) => i.path === item.path));
  if (!ch) return [];
  const idx = ch.items.findIndex((i) => i.path === item.path);
  return ch.items
    .filter((_, i) => i !== idx)
    .slice(Math.max(0, idx - 1), Math.max(0, idx - 1) + 3);
}

export function extractUniquePlaceholders(prompt: string): string[] {
  const matches =
    prompt.match(/<[A-Za-z0-9_.\s/-]{2,40}>|\[[A-Za-z0-9_.\s/-]{2,40}\]/g) ?? [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const m of matches) {
    if (!seen.has(m)) {
      seen.add(m);
      unique.push(m);
    }
  }
  return unique;
}

export function applyPromptVariables(
  prompt: string,
  values: Record<string, string>,
): string {
  let result = prompt;
  for (const [token, val] of Object.entries(values)) {
    const trimmed = val.trim();
    if (!trimmed) continue;
    result = result.split(token).join(trimmed);
  }
  return result;
}

export function pulseWater(strength = 1): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("emistack:water-pulse", { detail: { strength } }),
  );
}

const CART_STORAGE_KEY = "emistack:cart";
const SIDEBAR_STORAGE_KEY = "emistack:sidebar-collapsed";

export function loadCartSkills(fallback: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string");
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

export function saveCartSkills(skills: string[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(skills));
  } catch {
    /* ignore */
  }
}

export function loadSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function resolveInternalDocLink(
  linkedPath: string,
): PortalRoute | null {
  const clean = linkedPath.replace(/^\/+/, "");
  if (clean === "setup/README.md" || clean === "docs/readme/client-setup.md") {
    return { section: "install" };
  }
  if (
    clean === "docs/readme/catalog.md" ||
    clean === "docs/readme/choosing-configuration.md"
  ) {
    return { section: "catalog", category: "all" };
  }
  if (clean === "docs/readme/skills.md") {
    return { section: "catalog", category: "skills" };
  }
  if (clean === "docs/readme/agents.md") {
    return { section: "catalog", category: "agents" };
  }
  if (clean === "docs/readme/rules.md") {
    return { section: "catalog", category: "rules" };
  }
  if (clean === "docs/readme/templates.md") {
    return { section: "catalog", category: "templates" };
  }
  if (clean === "docs/readme/project-instructions.md") {
    return { section: "catalog", category: "project-instructions" };
  }
  return null;
}
