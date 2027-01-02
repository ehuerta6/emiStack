import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  Clock,
  Copy,
  FileText,
  Keyboard,
  Layers3,
  PackagePlus,
  PanelLeft,
  Route,
  Search,
  Sparkles,
  Terminal,
  Workflow,
  X,
} from "lucide-react";
import {
  catalog,
  categoryTitles,
  toolkitRepoSlug,
  type CatalogItem,
  type CategoryId,
  type GuidePath,
} from "./content";
import { playbookCategoryLabels, playbooks } from "./playbooks";
import { splitHighlightMatches, type TargetAgent } from "./portalUtils";

type PaletteGroup =
  | "Recent"
  | "Actions"
  | "Playbooks"
  | "Skills"
  | "Modules"
  | "Guides";

type PaletteResult =
  | {
      kind: "catalog";
      group: PaletteGroup;
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      isRecent?: boolean;
      item: CatalogItem;
    }
  | {
      kind: "playbook";
      group: PaletteGroup;
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      playbookId: string;
      kickoffPrompt: string;
    }
  | {
      kind: "guide";
      group: PaletteGroup;
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      guidePath: GuidePath;
    }
  | {
      kind: "action";
      group: PaletteGroup;
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      action:
        | "bundle"
        | "toggle-sidebar"
        | "shortcuts"
        | "agent:codex"
        | "agent:claude-code"
        | "agent:cursor"
        | "agent:gemini";
    };

const categoryIcons: Record<CategoryId, typeof Sparkles> = {
  skills: Sparkles,
  agents: Boxes,
  rules: Layers3,
  templates: FileText,
  "project-instructions": BookOpen,
};

function HighlightText({ text, query }: { text: string; query: string }) {
  const cleanQuery = query.replace(/^[/>]\s*/, "");
  const parts = splitHighlightMatches(text, cleanQuery);
  return (
    <>
      {parts.map((part, i) =>
        part.match ? (
          <mark key={i} className="search-mark">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

export default function CommandPalette({
  open,
  targetAgent,
  recentPaths,
  onClose,
  onSelectCatalogItem,
  onSelectPlaybook,
  onSelectGuide,
  onNavigateBundle,
  onSetAgent,
  onToggleSidebar,
  onOpenShortcuts,
}: {
  open: boolean;
  targetAgent: TargetAgent;
  recentPaths: string[];
  onClose: () => void;
  onSelectCatalogItem: (item: CatalogItem) => void;
  onSelectPlaybook: (playbookId: string) => void;
  onSelectGuide: (path: GuidePath) => void;
  onNavigateBundle: () => void;
  onSetAgent: (agent: TargetAgent) => void;
  onToggleSidebar: () => void;
  onOpenShortcuts: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const allEntries = useMemo<PaletteResult[]>(() => {
    const guides: PaletteResult[] = [
      {
        kind: "guide",
        group: "Guides",
        id: "guide:workflows",
        title: "Workflows Guide",
        subtitle: "Scenario-based entry routes and end-to-end recipes",
        badge: "Guide",
        guidePath: "WORKFLOWS.md",
      },
      {
        kind: "guide",
        group: "Guides",
        id: "guide:readme",
        title: "Repository Guide (README.md)",
        subtitle: "Architecture map, precedence rules, and setup overview",
        badge: "Guide",
        guidePath: "README.md",
      },
      {
        kind: "guide",
        group: "Guides",
        id: "guide:agents",
        title: "AGENTS.md",
        subtitle: "Canonical operating rules for agents inside emiStack",
        badge: "Guide",
        guidePath: "AGENTS.md",
      },
    ];

    const quickActions: PaletteResult[] = [
      {
        kind: "action",
        group: "Actions",
        id: "action:bundle",
        title: "Open CLI Install Builder",
        subtitle: "Assemble profiles or skills into one npx skills add command",
        badge: "Install",
        action: "bundle",
      },
      {
        kind: "action",
        group: "Actions",
        id: "action:sidebar",
        title: "Toggle Sidebar Collapse",
        subtitle: "Switch between full navigation and compact icon rail ([)",
        badge: "View",
        action: "toggle-sidebar",
      },
      {
        kind: "action",
        group: "Actions",
        id: "action:shortcuts",
        title: "View Keyboard Shortcuts",
        subtitle: "Open the complete keyboard shortcut cheat sheet (?)",
        badge: "Help",
        action: "shortcuts",
      },
      ...(
        ["codex", "claude-code", "cursor", "gemini"] as const
      ).map((agent) => ({
        kind: "action" as const,
        group: "Actions" as const,
        id: `action:agent:${agent}`,
        title: `Switch target agent to ${agent}`,
        subtitle: `Generate npx skills add commands for ${agent}`,
        badge: targetAgent === agent ? "Active" : "Agent",
        action: `agent:${agent}` as
          | "agent:codex"
          | "agent:claude-code"
          | "agent:cursor"
          | "agent:gemini",
      })),
    ];

    const pbEntries: PaletteResult[] = playbooks.map((pb) => ({
      kind: "playbook",
      group: "Playbooks",
      id: `playbook:${pb.id}`,
      title: pb.title,
      subtitle: `${playbookCategoryLabels[pb.category]} · ${pb.signal}`,
      badge: "Playbook",
      playbookId: pb.id,
      kickoffPrompt: pb.kickoffPrompt,
    }));

    const catalogEntries: PaletteResult[] = catalog.map((item) => ({
      kind: "catalog",
      group: item.category === "skills" ? "Skills" : "Modules",
      id: `catalog:${item.id}`,
      title: item.title,
      subtitle: item.description,
      badge: categoryTitles[item.category],
      item,
    }));

    return [...quickActions, ...pbEntries, ...catalogEntries, ...guides];
  }, [targetAgent]);

  const results = useMemo(() => {
    const raw = query.trim();
    const q = raw.toLowerCase();
    if (!q) {
      const recentSet = new Set(recentPaths);
      const recentEntries: PaletteResult[] = recentPaths
        .map((path) => catalog.find((item) => item.path === path))
        .filter((item): item is CatalogItem => Boolean(item))
        .map((item) => ({
          kind: "catalog" as const,
          group: "Recent" as const,
          id: `recent:${item.id}`,
          title: item.title,
          subtitle: item.path,
          badge: "Recent",
          isRecent: true,
          item,
        }));

      const starterPlaybookIds = [
        "idea-to-shipped",
        "bug-regression",
        "single-issue",
        "multi-agent-debate-council",
      ];
      const starterSkillSlugs = [
        "grill-me",
        "github-flow",
        "implement-issue",
        "debug-with-evidence",
        "review-pr",
      ];
      const starterPlaybooks = starterPlaybookIds
        .map((id) =>
          allEntries.find((e) => e.kind === "playbook" && e.playbookId === id),
        )
        .filter((e): e is PaletteResult => Boolean(e));
      const starterSkills = starterSkillSlugs
        .map((slug) =>
          allEntries.find(
            (e) =>
              e.kind === "catalog" &&
              e.item.skillSlug === slug &&
              !recentSet.has(e.item.path),
          ),
        )
        .filter((e): e is PaletteResult => Boolean(e));
      return [
        ...recentEntries,
        ...allEntries.filter((e) => e.id === "action:bundle" || e.id === "action:shortcuts"),
        ...starterPlaybooks,
        ...starterSkills,
        ...allEntries.filter((e) => e.kind === "guide"),
      ];
    }

    // Prefix modes: "/" filters skills only, ">" filters quick actions
    if (raw.startsWith("/")) {
      const sub = q.slice(1).trim();
      return allEntries
        .filter((e) => e.kind === "catalog" && e.item.category === "skills")
        .filter((e) =>
          !sub
            ? true
            : `${e.title} ${e.subtitle} ${e.kind === "catalog" ? e.item.path : ""}`
                .toLowerCase()
                .includes(sub),
        )
        .slice(0, 16);
    }

    if (raw.startsWith(">")) {
      const sub = q.slice(1).trim();
      return allEntries
        .filter((e) => e.kind === "action")
        .filter((e) =>
          !sub ? true : `${e.title} ${e.subtitle}`.toLowerCase().includes(sub),
        )
        .slice(0, 16);
    }

    return allEntries
      .filter((entry) => {
        const haystack =
          entry.kind === "catalog"
            ? `${entry.title} ${entry.subtitle} ${entry.item.path} ${entry.badge}`
            : `${entry.title} ${entry.subtitle} ${entry.badge}`;
        return haystack.toLowerCase().includes(q);
      })
      .slice(0, 16);
  }, [allEntries, query, recentPaths]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    setCopiedId(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length ? (prev + 1) % results.length : 0,
        );
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0,
        );
      } else if (event.key === "Enter" && results[activeIndex]) {
        event.preventDefault();
        activate(results[activeIndex]);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, onClose]);

  function activate(entry: PaletteResult) {
    if (entry.kind === "catalog") {
      onSelectCatalogItem(entry.item);
    } else if (entry.kind === "playbook") {
      onSelectPlaybook(entry.playbookId);
    } else if (entry.kind === "guide") {
      onSelectGuide(entry.guidePath);
    } else if (entry.action === "bundle") {
      onNavigateBundle();
    } else if (entry.action === "toggle-sidebar") {
      onToggleSidebar();
    } else if (entry.action === "shortcuts") {
      onOpenShortcuts();
    } else if (entry.action.startsWith("agent:")) {
      onSetAgent(entry.action.replace("agent:", "") as TargetAgent);
    }
    onClose();
  }

  async function quickCopy(
    event: React.MouseEvent,
    id: string,
    text: string,
  ) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  }

  if (!open) return null;

  return (
    <div className="palette-backdrop" role="presentation" onClick={onClose}>
      <div
        className="palette-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Quick search emiStack"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="palette-input-row">
          <Search size={17} className="palette-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules, / for skills, > for actions…"
            aria-label="Search emiStack"
          />
          {query && (
            <button
              className="palette-clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <X size={15} />
            </button>
          )}
          <button
            className="palette-esc"
            onClick={onClose}
            aria-label="Close search"
          >
            ESC
          </button>
        </div>

        <div className="palette-results" role="listbox" aria-label="Search results">
          {results.length ? (
            results.map((entry, idx) => {
              const showGroupHeader =
                idx === 0 || results[idx - 1].group !== entry.group;
              const isSelected = idx === activeIndex;
              const Icon =
                entry.kind === "catalog"
                  ? entry.isRecent
                    ? Clock
                    : categoryIcons[entry.item.category]
                  : entry.kind === "playbook"
                    ? Route
                    : entry.kind === "guide"
                      ? entry.guidePath === "WORKFLOWS.md"
                        ? Workflow
                        : entry.guidePath === "AGENTS.md"
                          ? Terminal
                          : FileText
                      : entry.action === "toggle-sidebar"
                        ? PanelLeft
                        : entry.action === "shortcuts"
                          ? Keyboard
                          : entry.action.startsWith("agent:")
                            ? Terminal
                            : PackagePlus;

              const copyPayload =
                entry.kind === "catalog" && entry.item.skillSlug
                  ? `npx skills add ${toolkitRepoSlug} -g -a ${targetAgent} -s ${entry.item.skillSlug} -y`
                  : entry.kind === "playbook"
                    ? entry.kickoffPrompt
                    : null;

              const copyLabel =
                entry.kind === "playbook" ? "Copy prompt" : "Copy CLI";

              return (
                <div key={entry.id}>
                  {showGroupHeader && (
                    <div className="palette-group-label">{entry.group}</div>
                  )}
                  <div
                    role="option"
                    aria-selected={isSelected}
                    className={`palette-item ${isSelected ? "palette-item-active" : ""}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => activate(entry)}
                  >
                    <span className="palette-item-icon">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="palette-item-copy">
                      <strong>
                        <HighlightText text={entry.title} query={query} />
                      </strong>
                      <span>
                        <HighlightText text={entry.subtitle} query={query} />
                      </span>
                    </span>
                    <span className="palette-item-meta">
                      {copyPayload && (
                        <button
                          type="button"
                          className="palette-quick-copy"
                          onClick={(e) => quickCopy(e, entry.id, copyPayload)}
                          title={copyLabel}
                        >
                          {copiedId === entry.id ? (
                            <>
                              <Check size={12} /> Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> {copyLabel}
                            </>
                          )}
                        </button>
                      )}
                      <span className="palette-badge">{entry.badge}</span>
                      <ArrowRight
                        size={13}
                        className="palette-arrow"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="palette-empty">
              <p>No matching skills, playbooks, or guides for “{query}”.</p>
            </div>
          )}
        </div>

        <div className="palette-footer">
          <span>
            <kbd>/</kbd> skills
          </span>
          <span>
            <kbd>&gt;</kbd> actions
          </span>
          <span>
            <kbd>g</kbd> + <kbd>o</kbd>/<kbd>e</kbd>/<kbd>p</kbd>/<kbd>i</kbd> jump
          </span>
          <span>
            <kbd>?</kbd> shortcuts
          </span>
        </div>
      </div>
    </div>
  );
}
