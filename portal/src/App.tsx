import {
  Children,
  isValidElement,
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  FileCode2,
  FileText,
  Github,
  Layers3,
  Menu,
  PackagePlus,
  Route,
  Search,
  Sparkles,
  Terminal,
  Workflow,
  X,
} from "lucide-react";
import {
  catalog,
  categoryCounts,
  categoryTitles,
  loadGuide,
  loadMarkdown,
  skillProfiles,
  toolkitRepoSlug,
  type CatalogItem,
  type CategoryId,
  type GuidePath,
} from "./content";
import {
  playbookCategoryLabels,
  playbooks,
  type PlaybookCategory,
} from "./playbooks";
import RunbookFlowDiagram from "./RunbookFlowDiagram";
import WaterHorizon from "./WaterHorizon";
import CommandPalette from "./CommandPalette";
import {
  buildExploreChapters,
  buildHashForRoute,
  buildPlaybookCli,
  estimateReadingStats,
  featuredCategoryPaths,
  getPlaybookSkillSlugs,
  groupSkillsByDomain,
  loadRecentPaths,
  parseRouteFromHash,
  recordRecentPath,
  splitHighlightMatches,
  splitPromptPlaceholders,
  tokenizeCodeLine,
  type TargetAgent,
  type TopSection,
} from "./portalUtils";

const TARGET_AGENTS: readonly TargetAgent[] = [
  "codex",
  "claude-code",
  "cursor",
  "gemini",
];

const repository = "https://github.com/ehuerta6/emiStack";
const loadReader = () => import("react-markdown");
const ReactMarkdown = lazy(loadReader);

const categoryIcons: Record<CategoryId, typeof Sparkles> = {
  skills: Sparkles,
  agents: Boxes,
  rules: Layers3,
  templates: FileText,
  "project-instructions": BookOpen,
};

const categorySummaries: Record<CategoryId, string> = {
  skills: "Repeatable workflows for focused, high-quality tasks",
  agents: "Specialized roles for work that benefits from isolation",
  rules: "Stable constraints and quality bars across sessions",
  templates: "Starting points for specs, issues, PRs, and handoffs",
  "project-instructions": "Long-running context presets for workspaces",
};

const categories = Object.keys(categoryTitles) as CategoryId[];

type StarterWorkflow =
  | { id: string; kind: "playbook"; title: string; meta: string; playbookId: string }
  | { id: string; kind: "profile"; title: string; meta: string; profileKey: string };

const starterWorkflows: StarterWorkflow[] = [
  {
    id: "idea-to-shipped",
    kind: "playbook",
    title: "Go from idea to shipped",
    meta: "11-step playbook",
    playbookId: "idea-to-shipped",
  },
  {
    id: "bug-regression",
    kind: "playbook",
    title: "Debug a stubborn bug",
    meta: "5-step playbook",
    playbookId: "bug-regression",
  },
  {
    id: "multi-agent-debate-council",
    kind: "playbook",
    title: "Multi-agent debate council",
    meta: "3-step playbook",
    playbookId: "multi-agent-debate-council",
  },
  {
    id: "core-bundle",
    kind: "profile",
    title: "Adopt the core setup",
    meta: "6-skill CLI bundle",
    profileKey: "core",
  },
  {
    id: "review-bundle",
    kind: "profile",
    title: "Strict PR review & audit",
    meta: "5-skill CLI bundle",
    profileKey: "review",
  },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

function headingText(value: string) {
  return value
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\\(.)/g, "$1");
}

function nodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: React.ReactNode }>(node))
    return nodeText(node.props.children);
  return "";
}

function extractHeadings(content: string) {
  const markdown = content.replace(/```[\s\S]*?```/g, "");
  return [...markdown.matchAll(/^##\s+(.+)$/gm)].map((match) => {
    const title = match[1].trim();
    return { title, id: slugify(headingText(title)) };
  });
}

function githubUrl(path: string) {
  return `${repository}/blob/main/${path}`;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const parts = splitHighlightMatches(text, query);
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

function PromptWithPlaceholders({ prompt }: { prompt: string }) {
  const parts = useMemo(() => splitPromptPlaceholders(prompt), [prompt]);
  return (
    <>
      {parts.map((part, i) =>
        part.isPlaceholder ? (
          <span key={i} className="prompt-placeholder">
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const rawText = useMemo(() => nodeText(children).replace(/\n$/, ""), [children]);
  const highlightedLines = useMemo(
    () => rawText.split("\n").map((line) => tokenizeCodeLine(line)),
    [rawText],
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-block-wrap">
      <button
        type="button"
        className="code-copy-btn"
        onClick={handleCopy}
        aria-label="Copy code block"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
      <pre className="code-block">
        <code>
          {highlightedLines.map((tokens, lineIdx) => (
            <span key={lineIdx}>
              {tokens.map((tok, tokIdx) =>
                tok.kind === "plain" ? (
                  tok.text
                ) : (
                  <span key={tokIdx} className={`code-tok-${tok.kind}`}>
                    {tok.text}
                  </span>
                ),
              )}
              {lineIdx < highlightedLines.length - 1 ? "\n" : ""}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const Markdown = memo(function Markdown({
  content,
  path,
  onOpen,
  onOpenGuide,
  onJumpCategory,
  onOpenPlaybooks,
}: {
  content: string;
  path: string;
  onOpen: (item: CatalogItem) => void;
  onOpenGuide: (path: GuidePath, hash: string) => void;
  onJumpCategory?: (category: CategoryId) => void;
  onOpenPlaybooks?: () => void;
}) {
  const linkBase = githubUrl(path);
  const preview = content
    .replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, "")
    .replace(/^\s*# [^\r\n]+\r?\n+/, "")
    .replace(/^(?:\s*<(?:h1|p)\s+align="center"[^>]*>[\s\S]*?<\/(?:h1|p)>\s*)+/i, "");

  return (
    <div className="markdown-body">
      <Suspense fallback={<p role="status">Rendering Markdown…</p>}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children, ...props }) => (
              <h1 id={slugify(nodeText(children))} {...props}>
                {children}
              </h1>
            ),
            h2: ({ children, ...props }) => (
              <h2 tabIndex={-1} id={slugify(nodeText(children))} {...props}>
                {children}
              </h2>
            ),
            h3: ({ children, ...props }) => (
              <h3 id={slugify(nodeText(children))} {...props}>
                {children}
              </h3>
            ),
            a: ({ href = "", children, ...props }) => {
              if (href.startsWith("#"))
                return (
                  <a href={href} {...props}>
                    {children}
                  </a>
                );
              let destination = href;
              try {
                destination = new URL(href, linkBase).href;
              } catch {
                /* keep original href */
              }
              const linkedPath = destination.match(
                /github\.com\/ehuerta6\/emiStack\/blob\/main\/(.+?)(?:#.*)?$/i,
              )?.[1];
              const linkedItem =
                linkedPath &&
                catalog.find(
                  (item) => item.path === decodeURIComponent(linkedPath),
                );
              const guidePath: GuidePath | null =
                linkedPath === "README.md" ||
                linkedPath === "WORKFLOWS.md" ||
                linkedPath === "AGENTS.md"
                  ? linkedPath
                  : null;
              if (guidePath && guidePath !== path)
                return (
                  <a
                    href={`#${new URL(destination).hash.slice(1)}`}
                    {...props}
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenGuide(guidePath, new URL(destination).hash.slice(1));
                    }}
                  >
                    {children}
                  </a>
                );
              if (linkedPath === path && new URL(destination).hash) {
                return (
                  <a href={new URL(destination).hash} {...props}>
                    {children}
                  </a>
                );
              }
              if (linkedItem)
                return (
                  <a
                    href="#"
                    {...props}
                    onClick={(event) => {
                      event.preventDefault();
                      onOpen(linkedItem);
                    }}
                  >
                    {children}
                  </a>
                );
              const external = /^https?:/.test(destination);
              return (
                <a
                  href={destination}
                  {...props}
                  {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {children}
                </a>
              );
            },
            table: ({ children }) => (
              <div className="table-scroll" tabIndex={0}>
                <table>{children}</table>
              </div>
            ),
            pre: ({ children }) => {
              const child = Children.only(children);
              if (
                isValidElement<{
                  className?: string;
                  children?: React.ReactNode;
                }>(child) &&
                child.props.className?.split(" ").includes("language-mermaid")
              ) {
                return (
                  <RunbookFlowDiagram
                    kind={path === "README.md" ? "readme" : "workflows"}
                    onJumpCategory={onJumpCategory}
                    onJumpAnchor={(anchor) => {
                      document.getElementById(anchor)?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                    onOpenPlaybooks={onOpenPlaybooks}
                  />
                );
              }
              return <CodeBlock>{children}</CodeBlock>;
            },
          }}
        >
          {preview}
        </ReactMarkdown>
      </Suspense>
    </div>
  );
});

function MarkdownDocument({
  content,
  path,
  tocActions,
  onOpen,
  onOpenGuide,
  onJumpCategory,
  onOpenPlaybooks,
}: {
  content: string;
  path: string;
  tocActions?: React.ReactNode;
  onOpen: (item: CatalogItem) => void;
  onOpenGuide: (path: GuidePath, hash: string) => void;
  onJumpCategory?: (category: CategoryId) => void;
  onOpenPlaybooks?: () => void;
}) {
  const headings = useMemo(() => extractHeadings(content), [content]);
  const articleRef = useRef<HTMLElement>(null);
  const tocRef = useRef<HTMLElement>(null);
  const [activeHeading, setActiveHeading] = useState(headings[0]?.id ?? "");
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 40) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [content]);

  useEffect(() => {
    const toc = tocRef.current;
    if (!toc || !activeHeading) return;
    const activeEl = toc.querySelector<HTMLElement>('a[aria-current="location"]');
    if (!activeEl) return;
    const tocRect = toc.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    if (elRect.top < tocRect.top + 24 || elRect.bottom > tocRect.bottom - 24) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [activeHeading]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article || !headings.length) return;
    let observer: IntersectionObserver | undefined;
    const observeHeadings = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]) setActiveHeading(visible[0].target.id);
        },
        { rootMargin: "-72px 0px -74% 0px", threshold: 0 },
      );
      article
        .querySelectorAll("h2[id]")
        .forEach((heading) => observer?.observe(heading));
    };
    observeHeadings();
    const mutations = new MutationObserver(observeHeadings);
    mutations.observe(article, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [content, headings]);

  const links = (
    <nav aria-label="Document sections">
      {headings.map((heading) => (
        <a
          key={heading.id}
          href={`#${heading.id}`}
          aria-current={activeHeading === heading.id ? "location" : undefined}
          onClick={(event) => {
            event.preventDefault();
            setActiveHeading(heading.id);
            const section = document.getElementById(heading.id);
            const drawer = event.currentTarget.closest("details");
            if (drawer) drawer.open = false;
            section?.focus({ preventScroll: true });
            section?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }}
        >
          {heading.title}
        </a>
      ))}
    </nav>
  );

  return (
    <>
      <div className="reading-progress-track" aria-hidden="true">
        <div
          className="reading-progress-fill"
          style={{ width: `${readProgress}%` }}
        />
      </div>
      <div className="document-layout">
        {headings.length > 0 && (
          <details className="document-toc-mobile">
            <summary>
              On this page <span>{headings.length} sections</span>
            </summary>
            {links}
          </details>
        )}
        <article className="document-article" ref={articleRef}>
          <Markdown
            content={content}
            path={path}
            onOpen={onOpen}
            onOpenGuide={onOpenGuide}
            onJumpCategory={onJumpCategory}
            onOpenPlaybooks={onOpenPlaybooks}
          />
        </article>
        {(headings.length > 0 || tocActions) && (
          <aside
            className="document-toc"
            ref={tocRef}
            aria-label="On this page"
          >
            {headings.length > 0 && (
              <>
                <p>On this page</p>
                {links}
              </>
            )}
            {tocActions && <div className="toc-quick-actions">{tocActions}</div>}
          </aside>
        )}
      </div>
    </>
  );
}

const AGENT_STORAGE_KEY = "emistack:agent";

function loadSavedAgent(): TargetAgent {
  try {
    const saved = window.localStorage.getItem(AGENT_STORAGE_KEY);
    if (
      saved === "codex" ||
      saved === "claude-code" ||
      saved === "cursor" ||
      saved === "gemini"
    ) {
      return saved;
    }
  } catch {
    /* storage unavailable */
  }
  return "codex";
}

function App() {
  const [section, setSection] = useState<TopSection>("overview");
  const [targetAgent, setTargetAgent] = useState<TargetAgent>(loadSavedAgent);
  const [installProfile, setInstallProfile] = useState<string>("core");
  const [catalogCategory, setCatalogCategory] = useState<CategoryId | "all">("all");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [selectedContent, setSelectedContent] = useState<string | null>(null);
  const [contentError, setContentError] = useState("");
  const [activeGuide, setActiveGuide] = useState<GuidePath>("WORKFLOWS.md");
  const [guideContents, setGuideContents] = useState<Partial<Record<GuidePath, string>>>({});
  const [guideError, setGuideError] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [highlightedPlaybook, setHighlightedPlaybook] = useState<string | null>(null);
  const [recentPaths, setRecentPaths] = useState<string[]>(loadRecentPaths);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(AGENT_STORAGE_KEY, targetAgent);
    } catch {
      /* storage unavailable */
    }
  }, [targetAgent]);

  const selectionRequest = useRef(0);
  const mainRef = useRef<HTMLElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);
  const pendingGuideAnchor = useRef("");
  const catalogScrollY = useRef(0);
  const chordGActive = useRef(false);
  const chordTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);

  const pushRouteHash = useCallback((nextHash: string, replace = false) => {
    if (window.location.hash === nextHash) return;
    if (replace) {
      window.history.replaceState(null, "", nextHash);
    } else {
      window.history.pushState(null, "", nextHash);
    }
  }, []);

  const showToast = useCallback((text: string, isError = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, isError });
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const focusMain = useCallback(() => {
    requestAnimationFrame(() => {
      mainRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const navigateSection = useCallback(
    (
      next: TopSection,
      options?: {
        category?: CategoryId | "all";
        guide?: GuidePath;
        playbookId?: string;
        installProfile?: string;
        skipHash?: boolean;
      },
    ) => {
      selectionRequest.current += 1;
      setSection(next);
      setSelected(null);
      setSelectedContent(null);
      setContentError("");
      setMobileMenuOpen(false);
      const nextCategory = options?.category ?? catalogCategory;
      const nextGuide = options?.guide ?? activeGuide;
      if (options?.category !== undefined) setCatalogCategory(options.category);
      if (options?.guide) setActiveGuide(options.guide);
      if (options?.installProfile) setInstallProfile(options.installProfile);
      if (next === "playbooks") {
        setHighlightedPlaybook(options?.playbookId ?? null);
      } else {
        setHighlightedPlaybook(null);
      }
      if (!options?.skipHash) {
        pushRouteHash(
          buildHashForRoute({
            section: next,
            category: next === "catalog" ? nextCategory : undefined,
            guide: next === "guides" ? nextGuide : undefined,
            playbookId: next === "playbooks" ? options?.playbookId : undefined,
            installProfile:
              next === "install"
                ? (options?.installProfile ?? installProfile)
                : undefined,
          }),
        );
      }
      focusMain();
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [activeGuide, catalogCategory, focusMain, installProfile, pushRouteHash],
  );

  const openGuide = useCallback(
    (path: GuidePath, hash = "") => {
      pendingGuideAnchor.current = hash;
      navigateSection("guides", { guide: path });
    },
    [navigateSection],
  );

  const openItem = useCallback(
    async (item: CatalogItem, options?: { skipHash?: boolean }) => {
      if (section === "catalog" && !selected) {
        catalogScrollY.current = window.scrollY;
      }
      const requestId = ++selectionRequest.current;
      setSection("catalog");
      setCatalogCategory(item.category);
      setSelected(item);
      setSelectedContent(null);
      setContentError("");
      setMobileMenuOpen(false);
      setRecentPaths((prev) => recordRecentPath(prev, item.path));
      if (!options?.skipHash) {
        pushRouteHash(
          buildHashForRoute({ section: "catalog", itemPath: item.path }),
        );
      }
      focusMain();
      window.scrollTo({ top: 0, behavior: "instant" });
      try {
        const [content] = await Promise.all([loadMarkdown(item), loadReader()]);
        if (selectionRequest.current !== requestId) return;
        setSelectedContent(content);
      } catch {
        if (selectionRequest.current === requestId) {
          setContentError(
            "This canonical file could not be loaded. Use the GitHub link to inspect its source.",
          );
        }
      }
    },
    [focusMain, pushRouteHash, section, selected],
  );

  const openByPath = useCallback(
    (path: string) => {
      const match = catalog.find((item) => item.path === path);
      if (match) void openItem(match);
    },
    [openItem],
  );

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast("Copy failed. Check clipboard permissions.", true);
      }
    },
    [showToast],
  );

  const copyItemMarkdown = useCallback(
    async (item: CatalogItem) => {
      try {
        const md = await loadMarkdown(item);
        await navigator.clipboard.writeText(md);
        showToast(`Copied ${item.title} Markdown`);
      } catch {
        showToast("Copy failed. Check clipboard permissions.", true);
      }
    },
    [showToast],
  );

  const copySkillCli = useCallback(
    async (slug: string) => {
      const cmd = `npx skills add ${toolkitRepoSlug} -g -a ${targetAgent} -s ${slug} -y`;
      await copyText(cmd, `Copied ${targetAgent} CLI for ${slug}`);
    },
    [copyText, targetAgent],
  );

  // Sync initial route and browser back/forward from URL hash (#1)
  useEffect(() => {
    const applyHashRoute = () => {
      const parsed = parseRouteFromHash(window.location.hash);
      if (!parsed) return;
      if (parsed.section === "catalog" && parsed.itemPath) {
        const match = catalog.find((item) => item.path === parsed.itemPath);
        if (match) {
          void openItem(match, { skipHash: true });
          return;
        }
      }
      navigateSection(parsed.section, {
        category: parsed.category,
        guide: parsed.guide,
        playbookId: parsed.playbookId,
        installProfile: parsed.installProfile,
        skipHash: true,
      });
    };
    applyHashRoute();
    window.addEventListener("hashchange", applyHashRoute);
    window.addEventListener("popstate", applyHashRoute);
    return () => {
      window.removeEventListener("hashchange", applyHashRoute);
      window.removeEventListener("popstate", applyHashRoute);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamic document.title per view / item (#3)
  useEffect(() => {
    if (section === "catalog" && selected) {
      document.title = `${selected.title} · emiStack`;
    } else if (section === "catalog") {
      const label =
        catalogCategory === "all"
          ? "Catalog"
          : categoryTitles[catalogCategory];
      document.title = `${label} · emiStack`;
    } else if (section === "playbooks") {
      document.title = "Playbooks · emiStack";
    } else if (section === "install") {
      document.title = "Install skills · emiStack";
    } else if (section === "guides") {
      document.title = `${activeGuide} · emiStack`;
    } else {
      document.title = "emiStack · Reusable workflows for shipping with AI";
    }
  }, [section, selected, catalogCategory, activeGuide]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, "/", and g + o/c/p/i/g chords (#5)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileMenuOpen(false);
        setPaletteOpen((open) => !open);
        return;
      }

      if (
        event.key === "/" &&
        !typing &&
        !paletteOpen &&
        !mobileMenuOpen &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }

      if (event.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
        mobileMenuBtnRef.current?.focus();
        return;
      }

      if (
        !typing &&
        !paletteOpen &&
        !mobileMenuOpen &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        const key = event.key.toLowerCase();
        if (chordGActive.current) {
          chordGActive.current = false;
          window.clearTimeout(chordTimer.current);
          if (key === "o") {
            event.preventDefault();
            navigateSection("overview");
          } else if (key === "c") {
            event.preventDefault();
            navigateSection("catalog");
          } else if (key === "p") {
            event.preventDefault();
            navigateSection("playbooks");
          } else if (key === "i") {
            event.preventDefault();
            navigateSection("install");
          } else if (key === "g") {
            event.preventDefault();
            navigateSection("guides");
          }
          return;
        }
        if (key === "g") {
          chordGActive.current = true;
          window.clearTimeout(chordTimer.current);
          chordTimer.current = window.setTimeout(() => {
            chordGActive.current = false;
          }, 800);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [paletteOpen, mobileMenuOpen, navigateSection]);

  // Mobile sheet focus trap & auto-close on desktop resize
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia("(min-width: 821px)");
    if (desktop.matches) {
      setMobileMenuOpen(false);
      return;
    }
    const onResize = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", onResize);

    const sheet = mobileSheetRef.current;
    const focusables = sheet
      ? Array.from(
          sheet.querySelectorAll<HTMLElement>(
            "a[href], button:not([disabled]), input:not([disabled])",
          ),
        )
      : [];
    focusables[0]?.focus();

    return () => desktop.removeEventListener("change", onResize);
  }, [mobileMenuOpen]);

  // Lazy load active guide when viewing Guides
  useEffect(() => {
    if (section !== "guides") return;
    if (guideContents[activeGuide]) {
      setGuideError("");
      return;
    }
    let active = true;
    setGuideError("");
    loadGuide(activeGuide)
      .then((content) => {
        if (active) {
          setGuideContents((prev) => ({ ...prev, [activeGuide]: content }));
        }
      })
      .catch(() => {
        if (active) {
          setGuideError(
            `Could not load ${activeGuide}. Open the canonical source on GitHub.`,
          );
        }
      });
    return () => {
      active = false;
    };
  }, [section, activeGuide, guideContents]);

  // Scroll to pending guide anchor once loaded
  useEffect(() => {
    if (section !== "guides") return;
    const content = guideContents[activeGuide];
    if (!content || !pendingGuideAnchor.current) return;
    const anchor = pendingGuideAnchor.current;
    pendingGuideAnchor.current = "";
    requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(anchor))?.scrollIntoView({
        behavior: "instant",
        block: "start",
      });
    });
  }, [section, activeGuide, guideContents]);

  // Scroll to highlighted playbook when jumped from Command Palette
  useEffect(() => {
    if (section !== "playbooks" || !highlightedPlaybook) return;
    requestAnimationFrame(() => {
      document
        .getElementById(`pb-${highlightedPlaybook}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [section, highlightedPlaybook]);

  const [activeExploreChapter, setActiveExploreChapter] = useState("main-flow");

  const sidebarExploreChapters = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    const filtered = catalog.filter((item) => {
      const matchesCat =
        catalogCategory === "all" || item.category === catalogCategory;
      const matchesQ =
        !q ||
        `${item.title} ${item.description} ${item.path} ${item.category}`
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesQ;
    });
    return buildExploreChapters(filtered);
  }, [catalogCategory, catalogQuery]);

  const jumpExploreSection = useCallback(
    (elementId: string, chapterId: string) => {
      setActiveExploreChapter(chapterId);
      document.getElementById(elementId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    },
    [],
  );

  const cycleTargetAgent = useCallback(() => {
    const idx = TARGET_AGENTS.indexOf(targetAgent);
    const next = TARGET_AGENTS[(idx + 1) % TARGET_AGENTS.length];
    setTargetAgent(next);
    showToast(`Target agent: ${next}`);
  }, [showToast, targetAgent]);

  const navItems: Array<{
    id: TopSection;
    label: string;
    icon: typeof Sparkles;
    count?: number;
  }> = [
    { id: "overview", label: "Overview", icon: Sparkles },
    { id: "catalog", label: "Explore", icon: Layers3, count: catalog.length },
    { id: "playbooks", label: "Playbooks", icon: Route, count: playbooks.length },
    { id: "install", label: "Install", icon: PackagePlus },
    { id: "guides", label: "Guides", icon: BookOpen },
  ];

  const guideLinks: Array<{ path: GuidePath; label: string }> = [
    { path: "WORKFLOWS.md", label: "WORKFLOWS.md" },
    { path: "README.md", label: "README.md" },
    { path: "AGENTS.md", label: "AGENTS.md" },
  ];

  return (
    <div className="app-root app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <aside className="site-sidebar" aria-label="Primary sidebar">
        <div className="sidebar-top">
          <div className="sidebar-brand-row">
            <button
              className="brand-button"
              aria-label="emiStack home"
              onClick={() => navigateSection("overview")}
            >
              <img className="brand-mark" src="/emiStack/logo-mark.svg" alt="" />
              <span className="brand-wordmark">emiStack</span>
            </button>
            <a
              className="header-icon-btn"
              href={repository}
              target="_blank"
              rel="noreferrer"
              aria-label="View emiStack on GitHub"
              title="GitHub repository"
            >
              <Github size={16} />
            </a>
          </div>

          <button
            className="sidebar-search-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search emiStack (Command K or Slash)"
          >
            <Search size={14} aria-hidden="true" />
            <span>Search</span>
            <kbd>⌘K</kbd>
          </button>
        </div>

        <nav className="sidebar-scroll" aria-label="Primary navigation">
          <div className="sidebar-nav-group">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <div key={item.id} className="sidebar-nav-block">
                  <button
                    className={`sidebar-nav-btn ${isActive ? "sidebar-nav-active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => navigateSection(item.id)}
                  >
                    <Icon size={15} className="sidebar-nav-icon" aria-hidden="true" />
                    <span className="sidebar-nav-label">{item.label}</span>
                    {item.count !== undefined && (
                      <span className="sidebar-nav-count">{item.count}</span>
                    )}
                  </button>

                  {item.id === "catalog" &&
                    section === "catalog" &&
                    !selected &&
                    sidebarExploreChapters.length > 0 && (
                      <div
                        className="sidebar-subnav"
                        aria-label="Explore chapters"
                      >
                        {sidebarExploreChapters.map((chapter) => {
                          const activeSub =
                            activeExploreChapter === chapter.id;
                          return (
                            <button
                              key={chapter.id}
                              type="button"
                              className={`sidebar-subnav-btn ${activeSub ? "sidebar-subnav-active" : ""}`}
                              aria-current={activeSub ? "location" : undefined}
                              onClick={() =>
                                jumpExploreSection(
                                  `explore-${chapter.id}`,
                                  chapter.id,
                                )
                              }
                            >
                              <span className="sidebar-subnav-num">
                                {chapter.number}
                              </span>
                              <span className="sidebar-subnav-text">
                                {chapter.title}
                              </span>
                            </button>
                          );
                        })}
                        {!catalogQuery.trim() && (
                          <button
                            type="button"
                            className={`sidebar-subnav-btn ${activeExploreChapter === "how-it-works" ? "sidebar-subnav-active" : ""}`}
                            aria-current={
                              activeExploreChapter === "how-it-works"
                                ? "location"
                                : undefined
                            }
                            onClick={() =>
                              jumpExploreSection(
                                "explore-how-it-works",
                                "how-it-works",
                              )
                            }
                          >
                            <span className="sidebar-subnav-num">·</span>
                            <span className="sidebar-subnav-text">
                              How it works
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                  {item.id === "guides" && section === "guides" && (
                    <div className="sidebar-subnav" aria-label="Guide files">
                      {guideLinks.map((g) => {
                        const activeSub = activeGuide === g.path;
                        return (
                          <button
                            key={g.path}
                            type="button"
                            className={`sidebar-subnav-btn ${activeSub ? "sidebar-subnav-active" : ""}`}
                            aria-current={activeSub ? "page" : undefined}
                            onClick={() => {
                              setActiveGuide(g.path);
                              pushRouteHash(
                                buildHashForRoute({
                                  section: "guides",
                                  guide: g.path,
                                }),
                              );
                            }}
                          >
                            <span className="sidebar-subnav-text">
                              {g.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <WaterHorizon variant="mini" />
          <button
            type="button"
            className="sidebar-agent-btn"
            title="Active target agent for CLI commands — click to switch"
            aria-label={`Active target agent: ${targetAgent}. Click to switch.`}
            onClick={cycleTargetAgent}
          >
            <span className="sidebar-agent-left">
              <span className="header-agent-dot" aria-hidden="true" />
              <span className="sidebar-agent-kicker">Agent</span>
            </span>
            <span className="sidebar-agent-val">{targetAgent}</span>
          </button>
        </div>
      </aside>

      <div className="app-content">
        <header className="mobile-topbar">
          <button
            className="brand-button"
            aria-label="emiStack home"
            onClick={() => navigateSection("overview")}
          >
            <img className="brand-mark" src="/emiStack/logo-mark.svg" alt="" />
            <span className="brand-wordmark">emiStack</span>
          </button>
          <div className="header-actions">
            <button
              className="cmd-trigger"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search emiStack"
            >
              <Search size={15} aria-hidden="true" />
            </button>
            <a
              className="header-icon-btn"
              href={repository}
              target="_blank"
              rel="noreferrer"
              aria-label="View emiStack on GitHub"
            >
              <Github size={16} />
            </a>
            <button
              ref={mobileMenuBtnRef}
              className="header-icon-btn mobile-menu-btn"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-sheet"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div
            className="mobile-sheet-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              ref={mobileSheetRef}
              id="mobile-nav-sheet"
              className="mobile-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mobile-sheet-group">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    className={`mobile-sheet-link ${section === item.id ? "mobile-sheet-active" : ""}`}
                    onClick={() => navigateSection(item.id)}
                  >
                    <span>{item.label}</span>
                    {item.count !== undefined && (
                      <span className="nav-count">{item.count}</span>
                    )}
                  </button>
                ))}
              </div>
              <div className="mobile-sheet-divider" />
              <div className="mobile-sheet-label">EXPLORE CATEGORIES</div>
              <div className="mobile-sheet-group">
                {categories.map((cat) => {
                  const Icon = categoryIcons[cat];
                  return (
                    <button
                      key={cat}
                      className="mobile-sheet-sublink"
                      onClick={() =>
                        navigateSection("catalog", { category: cat })
                      }
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{categoryTitles[cat]}</span>
                      <span className="nav-count">{categoryCounts[cat]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          className="site-main"
        >
          {section === "overview" && (
            <OverviewView
              targetAgent={targetAgent}
              onTargetAgent={setTargetAgent}
              onNavigate={navigateSection}
              onCopyText={copyText}
              onOpenPath={openByPath}
              onOpenPlaybook={(id) => {
                navigateSection("playbooks", { playbookId: id });
              }}
              onOpenInstallProfile={(profile) => {
                navigateSection("install", { installProfile: profile });
              }}
            />
          )}

          {section === "catalog" && !selected && (
            <CatalogView
              category={catalogCategory}
              targetAgent={targetAgent}
              onCategory={(cat) => {
                setCatalogCategory(cat);
                pushRouteHash(
                  buildHashForRoute({ section: "catalog", category: cat }),
                );
              }}
              query={catalogQuery}
              onQuery={setCatalogQuery}
              onOpen={openItem}
              onOpenInstall={() => navigateSection("install")}
              onActiveChapterChange={setActiveExploreChapter}
              onCopyMarkdown={copyItemMarkdown}
              onCopyCli={copySkillCli}
            />
          )}

          {section === "catalog" && selected && (
            <ReaderView
              item={selected}
              targetAgent={targetAgent}
              content={selectedContent}
              error={contentError}
              onBack={() => {
                setSelected(null);
                pushRouteHash(
                  buildHashForRoute({
                    section: "catalog",
                    category: catalogCategory,
                  }),
                );
                focusMain();
                requestAnimationFrame(() => {
                  window.scrollTo({
                    top: catalogScrollY.current,
                    behavior: "instant",
                  });
                });
              }}
              onOpen={openItem}
              onOpenGuide={openGuide}
              onOpenPlaybook={(id) => {
                navigateSection("playbooks", { playbookId: id });
              }}
              onCopyMarkdown={copyItemMarkdown}
              onCopyCli={copySkillCli}
            />
          )}

          {section === "playbooks" && (
            <PlaybooksView
              targetAgent={targetAgent}
              highlightedId={highlightedPlaybook}
              onOpenPath={openByPath}
              onOpenWorkflows={() => openGuide("WORKFLOWS.md")}
              onCopyKickoff={(title, prompt) =>
                void copyText(prompt, `Copied kickoff prompt · ${title}`)
              }
              onCopyCli={(cmd, title) =>
                void copyText(cmd, `Copied ${targetAgent} CLI · ${title}`)
              }
            />
          )}

          {section === "install" && (
            <InstallView
              targetAgent={targetAgent}
              onTargetAgent={setTargetAgent}
              initialProfile={installProfile}
              onOpenCatalogCategory={(cat) =>
                navigateSection("catalog", { category: cat })
              }
              onCopyCommand={(cmd) => void copyText(cmd, "Install command copied")}
            />
          )}

          {section === "guides" && (
            <GuidesView
              activeGuide={activeGuide}
              onSelectGuide={(g) => {
                setActiveGuide(g);
                pushRouteHash(buildHashForRoute({ section: "guides", guide: g }));
              }}
              content={guideContents[activeGuide] ?? null}
              error={guideError}
              onOpen={openItem}
              onOpenGuide={openGuide}
              onJumpCategory={(cat) =>
                navigateSection("catalog", { category: cat })
              }
              onOpenPlaybooks={() => navigateSection("playbooks")}
            />
          )}
        </main>

        <footer className="site-footer">
          <div className="footer-inner">
            <span>emiStack · Canonical configuration lives in Git</span>
            <div className="footer-links">
              <button
                className="footer-link-btn"
                onClick={() => openGuide("AGENTS.md")}
              >
                AGENTS.md
              </button>
              <button
                className="footer-link-btn"
                onClick={() => openGuide("README.md")}
              >
                README
              </button>
              <a href={`${repository}/tree/main`} target="_blank" rel="noreferrer">
                Source <ArrowRight size={12} />
              </a>
            </div>
          </div>
        </footer>
      </div>

      <CommandPalette
        open={paletteOpen}
        targetAgent={targetAgent}
        recentPaths={recentPaths}
        onClose={() => setPaletteOpen(false)}
        onSelectCatalogItem={(item) => void openItem(item)}
        onSelectPlaybook={(id) => {
          navigateSection("playbooks", { playbookId: id });
        }}
        onSelectGuide={(path) => openGuide(path)}
        onNavigateBundle={() => navigateSection("install")}
      />

      {toast && (
        <div
          className={`toast-pill ${toast.isError ? "toast-error" : ""}`}
          role={toast.isError ? "alert" : "status"}
          aria-live={toast.isError ? "assertive" : "polite"}
        >
          {toast.isError ? <CircleHelp size={14} /> : <Check size={14} />}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

function OverviewView({
  targetAgent,
  onTargetAgent,
  onNavigate,
  onCopyText,
  onOpenPath,
  onOpenPlaybook,
  onOpenInstallProfile,
}: {
  targetAgent: TargetAgent;
  onTargetAgent: (agent: TargetAgent) => void;
  onNavigate: (
    next: TopSection,
    options?: { category?: CategoryId | "all"; guide?: GuidePath },
  ) => void;
  onCopyText: (text: string, label: string) => Promise<void>;
  onOpenPath: (path: string) => void;
  onOpenPlaybook: (id: string) => void;
  onOpenInstallProfile: (profile: string) => void;
}) {
  const [copiedQuick, setCopiedQuick] = useState(false);
  const [multilineQuick, setMultilineQuick] = useState(false);
  const [activeStarterId, setActiveStarterId] = useState<string>(starterWorkflows[0].id);
  const [copiedStage, setCopiedStage] = useState(false);

  const coreSkills = skillProfiles.core?.skills ?? [];
  const quickCommand = useMemo(() => {
    const flags = coreSkills.map((s) => `-s ${s}`).join(" ");
    return `npx skills add ${toolkitRepoSlug} -g -a ${targetAgent} ${flags} -y`;
  }, [coreSkills, targetAgent]);

  const quickCommandDisplay = useMemo(() => {
    if (!multilineQuick) return quickCommand;
    return [
      `npx skills add ${toolkitRepoSlug} \\`,
      `  -g -a ${targetAgent} \\`,
      ...coreSkills.map((s) => `  -s ${s} \\`),
      `  -y`,
    ].join("\n");
  }, [coreSkills, multilineQuick, quickCommand, targetAgent]);

  const activeStarter =
    starterWorkflows.find((item) => item.id === activeStarterId) ??
    starterWorkflows[0];
  const activePlaybook =
    activeStarter.kind === "playbook"
      ? playbooks.find((p) => p.id === activeStarter.playbookId) ?? null
      : null;
  const activeProfile =
    activeStarter.kind === "profile"
      ? skillProfiles[activeStarter.profileKey] ?? null
      : null;
  const activeProfileCommand = useMemo(() => {
    if (!activeProfile) return "";
    const flags = activeProfile.skills.map((s) => `-s ${s}`).join(" ");
    return `npx skills add ${toolkitRepoSlug} -g -a ${targetAgent} ${flags} -y`;
  }, [activeProfile, targetAgent]);

  async function handleQuickCopy() {
    await onCopyText(
      quickCommandDisplay,
      `Copied core ${targetAgent} install command`,
    );
    setCopiedQuick(true);
    window.setTimeout(() => setCopiedQuick(false), 1800);
  }

  async function handleStageCopy(text: string, label: string) {
    await onCopyText(text, label);
    setCopiedStage(true);
    window.setTimeout(() => setCopiedStage(false), 1800);
  }

  return (
    <div className="page-container overview-container">
      <section className="hero-block">
        <div className="hero-copy">
          <p className="eyebrow">
            emiStack · {catalog.length} modules · {playbooks.length} playbooks
          </p>
          <h1>
            Reusable workflows for <em>shipping with AI</em>
          </h1>
          <p className="hero-lead">
            Canonical skills, agents, rules, templates, and playbooks for coding
            agents. Browse, inspect, and install from one place.
          </p>
          <div className="hero-cta-row">
            <button
              className="btn-primary"
              onClick={() => onNavigate("playbooks")}
            >
              <Route size={15} />
              <span>Explore playbooks</span>
            </button>
            <button
              className="btn-secondary"
              onClick={() => onNavigate("install")}
            >
              <PackagePlus size={15} />
              <span>Install skills</span>
            </button>
          </div>
        </div>

        <WaterHorizon variant="hero" />
      </section>

      <section className="quickstart-strip" aria-label="Quick install core skills">
        <div className="quickstart-top">
          <div className="quickstart-title">
            <Terminal size={14} aria-hidden="true" />
            <span>Install the core profile ({coreSkills.length} skills)</span>
          </div>
          <div className="quickstart-controls">
            <button
              type="button"
              className="quickstart-wrap-btn"
              aria-pressed={multilineQuick}
              onClick={() => setMultilineQuick((v) => !v)}
            >
              {multilineQuick ? "1-line" : "Multiline"}
            </button>
            <div className="segmented-mini" role="group" aria-label="Target agent">
              {TARGET_AGENTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={targetAgent === a}
                  className={targetAgent === a ? "seg-active" : ""}
                  onClick={() => {
                    onTargetAgent(a);
                    setCopiedQuick(false);
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="quickstart-cmd-row">
          {multilineQuick ? (
            <pre className="quickstart-code quickstart-code-multi">
              {quickCommandDisplay}
            </pre>
          ) : (
            <code className="quickstart-code">{quickCommandDisplay}</code>
          )}
          <button
            type="button"
            className="btn-copy-inline"
            onClick={handleQuickCopy}
          >
            {copiedQuick ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedQuick ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </section>

      <section className="how-it-works-grid" aria-label="How emiStack fits together">
        <div className="how-step">
          <span className="how-step-num">01</span>
          <div>
            <h3>Install skills once</h3>
            <p>
              Run <code>npx skills add</code> for your agent to load reusable
              engineering workflows globally.
            </p>
          </div>
        </div>
        <div className="how-step">
          <span className="how-step-num">02</span>
          <div>
            <h3>Start from a playbook</h3>
            <p>
              Pick the recipe matching your task and paste its kickoff prompt to
              run the full loop.
            </p>
          </div>
        </div>
        <div className="how-step">
          <span className="how-step-num">03</span>
          <div>
            <h3>Drop in rules & presets</h3>
            <p>
              Copy Markdown rules, agents, or project instructions into any repo
              that needs stricter guardrails.
            </p>
          </div>
        </div>
      </section>

      <section className="overview-section">
        <div className="section-bar">
          <div>
            <h2>Start with a workflow</h2>
            <p>Pick what you are doing right now to inspect the exact steps or command.</p>
          </div>
          <button
            className="section-link"
            onClick={() => onNavigate("playbooks")}
          >
            All {playbooks.length} playbooks <ArrowRight size={14} />
          </button>
        </div>

        <div className="starter-workbench">
          <div
            className="starter-rail"
            role="tablist"
            aria-label="Starter workflows"
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              const curIdx = starterWorkflows.findIndex(
                (w) => w.id === activeStarter.id,
              );
              const delta = event.key === "ArrowDown" ? 1 : -1;
              const nextIdx =
                (curIdx + delta + starterWorkflows.length) %
                starterWorkflows.length;
              setActiveStarterId(starterWorkflows[nextIdx].id);
              setCopiedStage(false);
              const tabs =
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
                  '[role="tab"]',
                );
              tabs[nextIdx]?.focus();
            }}
          >
            {starterWorkflows.map((wf) => {
              const selected = wf.id === activeStarter.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  className={`starter-tab ${selected ? "starter-tab-active" : ""}`}
                  onClick={() => {
                    setActiveStarterId(wf.id);
                    setCopiedStage(false);
                  }}
                >
                  <span className="starter-tab-title">{wf.title}</span>
                  <span className="starter-tab-meta">{wf.meta}</span>
                </button>
              );
            })}
          </div>

          <div className="starter-stage" role="tabpanel">
            {activeStarter.kind === "playbook" && activePlaybook && (
              <>
                <div className="starter-stage-head">
                  <div>
                    <span className="starter-stage-kicker">
                      {playbookCategoryLabels[activePlaybook.category]} ·{" "}
                      {activePlaybook.steps.length} steps
                    </span>
                    <h3>{activePlaybook.title}</h3>
                    <p>{activePlaybook.summary}</p>
                  </div>
                </div>

                <div className="starter-stage-block">
                  <span className="starter-stage-label">Route</span>
                  <div className="starter-chips">
                    {activePlaybook.steps.map((step, idx) => (
                      <span
                        key={`${activePlaybook.id}-${step.label}-${idx}`}
                        className="playbook-step-wrap"
                      >
                        <button
                          type="button"
                          className={`step-chip ${step.optional ? "step-optional" : ""}`}
                          onClick={() => step.path && onOpenPath(step.path)}
                          disabled={!step.path}
                        >
                          <span className="step-kind">{step.kind}</span>
                          <span>{step.label}</span>
                        </button>
                        {idx < activePlaybook.steps.length - 1 && (
                          <ArrowRight
                            size={11}
                            className="step-arrow"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="starter-stage-block">
                  <span className="starter-stage-label">Kickoff prompt</span>
                  <pre className="starter-prompt-box">
                    <PromptWithPlaceholders prompt={activePlaybook.kickoffPrompt} />
                  </pre>
                </div>

                <div className="starter-stage-foot">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      void handleStageCopy(
                        activePlaybook.kickoffPrompt,
                        `Copied kickoff prompt · ${activePlaybook.title}`,
                      )
                    }
                  >
                    {copiedStage ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedStage ? "Copied prompt" : "Copy kickoff prompt"}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-link-quiet"
                    onClick={() => onOpenPlaybook(activePlaybook.id)}
                  >
                    Inspect full playbook <ArrowRight size={13} />
                  </button>
                </div>
              </>
            )}

            {activeStarter.kind === "profile" && activeProfile && (
              <>
                <div className="starter-stage-head">
                  <div>
                    <span className="starter-stage-kicker">
                      CLI profile · {activeProfile.skills.length} skills ·{" "}
                      {targetAgent}
                    </span>
                    <h3>{activeStarter.title}</h3>
                    <p>{activeProfile.description}</p>
                  </div>
                </div>

                <div className="starter-stage-block">
                  <span className="starter-stage-label">Included skills</span>
                  <div className="starter-chips">
                    {activeProfile.skills.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        className="step-chip"
                        onClick={() => onOpenPath(`skills/${slug}/SKILL.md`)}
                      >
                        <span className="step-kind">skill</span>
                        <span>{slug}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="starter-stage-block">
                  <span className="starter-stage-label">Install command</span>
                  <pre className="starter-prompt-box">{activeProfileCommand}</pre>
                </div>

                <div className="starter-stage-foot">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      void handleStageCopy(
                        activeProfileCommand,
                        `Copied ${activeStarter.profileKey} ${targetAgent} command`,
                      )
                    }
                  >
                    {copiedStage ? <Check size={14} /> : <Copy size={14} />}
                    <span>
                      {copiedStage
                        ? "Copied command"
                        : `Copy ${targetAgent} command`}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-link-quiet"
                    onClick={() => onOpenInstallProfile(activeStarter.profileKey)}
                  >
                    Customize in Install <ArrowRight size={13} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <WaterHorizon variant="subtle" />

      <section className="overview-section">
        <div className="section-bar">
          <div>
            <h2>Browse the catalog</h2>
            <p>Every file is loaded directly from its canonical source in the repo.</p>
          </div>
          <button
            className="section-link"
            onClick={() => onNavigate("catalog", { category: "all" })}
          >
            View all {catalog.length} items <ArrowRight size={14} />
          </button>
        </div>

        <div className="editorial-list">
          {categories.map((cat) => {
            const Icon = categoryIcons[cat];
            const quickItems = (featuredCategoryPaths[cat] ?? [])
              .map((p) => catalog.find((item) => item.path === p))
              .filter((item): item is CatalogItem => Boolean(item));
            return (
              <div key={cat} className="editorial-row-wrap">
                <button
                  type="button"
                  className="editorial-row"
                  onClick={() => onNavigate("catalog", { category: cat })}
                >
                  <span className="editorial-row-icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="editorial-row-copy">
                    <strong>{categoryTitles[cat]}</strong>
                    <span>{categorySummaries[cat]}</span>
                  </span>
                  <span className="editorial-row-count">
                    {String(categoryCounts[cat]).padStart(2, "0")}
                  </span>
                  <ChevronRight
                    size={15}
                    className="editorial-row-arrow"
                    aria-hidden="true"
                  />
                </button>
                {quickItems.length > 0 && (
                  <div className="editorial-row-chips">
                    {quickItems.map((qi) => (
                      <button
                        key={qi.id}
                        type="button"
                        className="editorial-quick-chip"
                        onClick={() => onOpenPath(qi.path)}
                      >
                        {qi.skillSlug ?? qi.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function CatalogView({
  category,
  targetAgent,
  onCategory,
  query,
  onQuery,
  onOpen,
  onOpenInstall,
  onActiveChapterChange,
  onCopyMarkdown,
  onCopyCli,
}: {
  category: CategoryId | "all";
  targetAgent: TargetAgent;
  onCategory: (cat: CategoryId | "all") => void;
  query: string;
  onQuery: (q: string) => void;
  onOpen: (item: CatalogItem) => void;
  onOpenInstall: () => void;
  onActiveChapterChange: (id: string) => void;
  onCopyMarkdown: (item: CatalogItem) => void;
  onCopyCli: (slug: string) => void;
}) {
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      const matchesCat = category === "all" || item.category === category;
      const matchesQ =
        !q ||
        `${item.title} ${item.description} ${item.path} ${item.category}`
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesQ;
    });
  }, [category, query]);

  const chapters = useMemo(() => buildExploreChapters(items), [items]);
  const showExplainer = !query.trim();

  useEffect(() => {
    if (!chapters.length) return;
    onActiveChapterChange(chapters[0].id);
    const ids = [
      ...chapters.map((c) => `explore-${c.id}`),
      ...(showExplainer ? ["explore-how-it-works"] : []),
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          onActiveChapterChange(visible[0].target.id.replace(/^explore-/, ""));
        }
      },
      { rootMargin: "-48px 0px -68% 0px", threshold: 0 },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [chapters, showExplainer, onActiveChapterChange]);

  return (
    <div className="page-container explore-page">
      <div className="view-header explore-header">
        <div className="view-header-top">
          <div>
            <p className="eyebrow">
              EXPLORE · {catalog.length} CANONICAL MODULES
            </p>
            <h1 className="explore-title">
              {category === "all" ? (
                <>
                  Grouped by <em>when you reach for them</em>
                </>
              ) : (
                categoryTitles[category]
              )}
            </h1>
            <p className="view-lead">
              {category === "all"
                ? "Most people start with the main flow, then pull in shaping, auditing, or repo guardrails as needed. Click any module to read or copy its canonical file."
                : categorySummaries[category]}
            </p>
          </div>
          <span className="metric-counter">
            {String(items.length).padStart(2, "0")}
            <small>modules</small>
          </span>
        </div>

        <div className="toolbar-stack">
          <div className="search-input-wrap" role="search">
            <Search size={16} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder={`Filter ${category === "all" ? "skills, agents, rules, templates, presets" : categoryTitles[category].toLowerCase()} by name, topic, or path…`}
              aria-label="Filter explore modules"
            />
            {query && (
              <button
                className="clear-input-btn"
                aria-label="Clear filter"
                onClick={() => onQuery("")}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="pill-row" role="tablist" aria-label="Explore categories">
            <button
              role="tab"
              aria-selected={category === "all"}
              className={`pill-btn ${category === "all" ? "pill-active" : ""}`}
              onClick={() => onCategory("all")}
            >
              All <span>{catalog.length}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                role="tab"
                aria-selected={category === cat}
                className={`pill-btn ${category === cat ? "pill-active" : ""}`}
                onClick={() => onCategory(cat)}
              >
                {categoryTitles[cat]} <span>{categoryCounts[cat]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {chapters.length ? (
        <div className="explore-main">
            {chapters.map((chapter) => {
              const startItem = chapter.items.find(
                (i) => i.path === chapter.startWithPath,
              );
              return (
                <section
                  key={chapter.id}
                  id={`explore-${chapter.id}`}
                  className="explore-chapter"
                >
                  <header className="explore-chapter-head">
                    <div className="explore-chapter-titlegroup">
                      <span className="explore-chapter-num">
                        {chapter.number}
                      </span>
                      <h2>{chapter.title}</h2>
                      <span className="explore-chapter-count">
                        {chapter.items.length}
                      </span>
                    </div>
                    {startItem && (
                      <button
                        type="button"
                        className="explore-start-pill"
                        onClick={() => onOpen(startItem)}
                      >
                        <span>Start with</span>
                        <code>{chapter.startWithLabel}</code>
                        <ArrowRight size={12} aria-hidden="true" />
                      </button>
                    )}
                  </header>

                  <p className="explore-chapter-summary">{chapter.summary}</p>

                  <div className="explore-grid">
                    {chapter.items.map((item) => {
                      const handle = item.skillSlug
                        ? `/${item.skillSlug}`
                        : item.path.split("/").pop() ?? item.path;
                      return (
                        <div
                          key={item.id}
                          className="explore-card"
                          role="button"
                          tabIndex={0}
                          onClick={() => onOpen(item)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onOpen(item);
                            }
                          }}
                        >
                          <div className="explore-card-top">
                            <span className="explore-card-handle">
                              {handle}
                            </span>
                            <div className="explore-card-actions">
                              {item.skillSlug && (
                                <button
                                  type="button"
                                  className="mini-action-btn"
                                  title={`Copy ${targetAgent} CLI for ${item.skillSlug}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onCopyCli(item.skillSlug!);
                                  }}
                                >
                                  <Terminal size={11} /> CLI
                                </button>
                              )}
                              <button
                                type="button"
                                className="mini-action-btn"
                                title={`Copy Markdown for ${item.title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCopyMarkdown(item);
                                }}
                              >
                                <Copy size={11} /> MD
                              </button>
                            </div>
                          </div>
                          <h3 className="explore-card-title">
                            <HighlightText text={item.title} query={query} />
                          </h3>
                          <p className="explore-card-desc">
                            <HighlightText
                              text={item.description}
                              query={query}
                            />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {showExplainer && (
              <>
                <WaterHorizon variant="subtle" />
                <section
                  id="explore-how-it-works"
                  className="explore-explainer"
                  aria-label="How emiStack works"
                >
                <p className="eyebrow">HOW EMISTACK WORKS</p>
                <h2>What is a skill, and why do layers compound?</h2>
                <p className="explore-explainer-lead">
                  Modules are small, sharp Markdown instructions you hand your
                  coding agent so it works the way a senior engineer would.
                  Install the skills you want, drop in rules or presets, and
                  follow a process you actually trust.
                </p>

                <div className="explainer-trio">
                  <div className="explainer-col">
                    <h3>The problem</h3>
                    <p>
                      An agent is only as good as the process you give it. Left
                      to guess, it writes plausible code that skips edge cases
                      and quietly rots the codebase.
                    </p>
                  </div>
                  <div className="explainer-col">
                    <h3>The fix</h3>
                    <p>
                      Each skill encodes one repeatable habit—grilling a plan,
                      debugging with evidence, reviewing a diff—while rules and
                      agents enforce your standards every time.
                    </p>
                  </div>
                  <div className="explainer-col">
                    <h3>Why it compounds</h3>
                    <p>
                      Modules form a chain. Each stage&apos;s output is the next
                      stage&apos;s input—specs feed issues, issues feed verified
                      PRs, and retros sharpen the repo for the next session.
                    </p>
                  </div>
                </div>

                <div className="explainer-agents-bar">
                  <div>
                    <strong>Works in whatever agent you already use</strong>
                    <span>
                      Plain Markdown files, not a lock-in platform · codex ·
                      claude-code · cursor · gemini · {catalog.length} files
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onOpenInstall}
                  >
                    <PackagePlus size={14} />
                    <span>Open Install builder</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </section>
              </>
            )}

            <div className="catalog-source-note">
              <FileCode2 size={14} aria-hidden="true" />
              <span>
                Generated directly from canonical Markdown files in the
                repository.
              </span>
            </div>
        </div>
      ) : (
        <div className="empty-panel">
          <Search size={20} />
          <h2>No matching modules</h2>
          <p>Try a broader keyword or switch back to All categories.</p>
          <button
            className="btn-secondary"
            onClick={() => {
              onQuery("");
              onCategory("all");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}

function ReaderView({
  item,
  targetAgent,
  content,
  error,
  onBack,
  onOpen,
  onOpenGuide,
  onOpenPlaybook,
  onCopyMarkdown,
  onCopyCli,
}: {
  item: CatalogItem;
  targetAgent: TargetAgent;
  content: string | null;
  error: string;
  onBack: () => void;
  onOpen: (next: CatalogItem) => void;
  onOpenGuide: (path: GuidePath, hash: string) => void;
  onOpenPlaybook: (id: string) => void;
  onCopyMarkdown: (item: CatalogItem) => void;
  onCopyCli: (slug: string) => void;
}) {
  const Icon = categoryIcons[item.category];
  const stats = useMemo(
    () => (content ? estimateReadingStats(content) : null),
    [content],
  );
  const { prevItem, nextItem } = useMemo(() => {
    const siblings = catalog.filter((c) => c.category === item.category);
    const idx = siblings.findIndex((c) => c.id === item.id);
    return {
      prevItem: idx > 0 ? siblings[idx - 1] : null,
      nextItem: idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null,
    };
  }, [item.category, item.id]);

  const relatedPlaybooks = useMemo(
    () =>
      playbooks.filter(
        (pb) =>
          pb.steps.some((step) => step.path === item.path) ||
          pb.rules.includes(item.path),
      ),
    [item.path],
  );
  const usageHint = useMemo(() => {
    switch (item.category) {
      case "skills":
        return `Install via CLI for ${targetAgent} (uses your active target agent) or copy the Markdown directly into your local skills directory.`;
      case "rules":
        return "Copy this Markdown into your project's AGENTS.md, CLAUDE.md, or .cursor/rules/ so your agent enforces these guardrails automatically.";
      case "agents":
        return "Use this role definition when spawning a focused subagent or paste it at the top of an isolated review or research session.";
      case "project-instructions":
        return "Copy into your repository root as AGENTS.md / CLAUDE.md (or workspace custom instructions) to set long-running project context.";
      case "templates":
        return "Copy this Markdown structure as a starting point for a new issue, plan, handoff note, or pull request description.";
    }
  }, [item.category, targetAgent]);

  return (
    <div className="page-container reading-container">
      <div className="reader-breadcrumb">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={14} /> Back to {categoryTitles[item.category]}
        </button>
        <span className="reader-path">{item.path}</span>
      </div>

      <header className="reader-header">
        <div className="reader-kicker">
          <Icon size={14} aria-hidden="true" />
          <span>{categoryTitles[item.category].toUpperCase()}</span>
          {stats && (
            <span className="reader-meta-stats">
              ~{stats.minutes} min read · {stats.lines} lines
            </span>
          )}
        </div>
        <h1>{item.title}</h1>
        {item.skillSlug && <p className="reader-subtitle">{item.description}</p>}
        <div className="reader-actions">
          <button
            className="btn-primary"
            onClick={() => onCopyMarkdown(item)}
          >
            <Copy size={14} /> Copy Markdown
          </button>
          {item.skillSlug && (
            <button
              className="btn-secondary"
              onClick={() => onCopyCli(item.skillSlug!)}
            >
              <Terminal size={14} /> Copy {targetAgent} CLI
            </button>
          )}
          <a
            className="btn-ghost"
            href={githubUrl(item.path)}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={14} /> Source on GitHub <ArrowRight size={12} />
          </a>
        </div>

        <div className="reader-usage-box">
          <strong>How to use</strong>
          <span>{usageHint}</span>
        </div>

        {relatedPlaybooks.length > 0 && (
          <div className="reader-playbooks-row">
            <span className="reader-playbooks-label">Used in playbooks:</span>
            <div className="reader-playbooks-chips">
              {relatedPlaybooks.map((pb) => (
                <button
                  key={pb.id}
                  type="button"
                  className="rule-chip"
                  onClick={() => onOpenPlaybook(pb.id)}
                >
                  <Route size={11} aria-hidden="true" />
                  <span>{pb.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <div className="reader-body">
        {content ? (
          <MarkdownDocument
            content={content}
            path={item.path}
            tocActions={
              <>
                <button
                  type="button"
                  className="toc-action-btn"
                  onClick={() => onCopyMarkdown(item)}
                >
                  <Copy size={12} /> Copy Markdown
                </button>
                {item.skillSlug && (
                  <button
                    type="button"
                    className="toc-action-btn"
                    onClick={() => onCopyCli(item.skillSlug!)}
                  >
                    <Terminal size={12} /> Copy {targetAgent} CLI
                  </button>
                )}
              </>
            }
            onOpen={onOpen}
            onOpenGuide={onOpenGuide}
          />
        ) : error ? (
          <div className="state-banner state-error" role="alert">
            <CircleHelp size={17} />
            <p>{error}</p>
          </div>
        ) : (
          <div className="state-banner" role="status">
            <span className="spinner" />
            <p>Loading canonical Markdown…</p>
          </div>
        )}
      </div>

      {(prevItem || nextItem) && (
        <nav
          className="reader-pager"
          aria-label={`More in ${categoryTitles[item.category]}`}
        >
          {prevItem ? (
            <button
              type="button"
              className="reader-pager-btn"
              onClick={() => onOpen(prevItem)}
            >
              <span className="reader-pager-label">
                <ArrowLeft size={12} /> Previous
              </span>
              <span className="reader-pager-title">{prevItem.title}</span>
            </button>
          ) : (
            <span />
          )}
          {nextItem && (
            <button
              type="button"
              className="reader-pager-btn reader-pager-next"
              onClick={() => onOpen(nextItem)}
            >
              <span className="reader-pager-label">
                Next <ArrowRight size={12} />
              </span>
              <span className="reader-pager-title">{nextItem.title}</span>
            </button>
          )}
        </nav>
      )}
    </div>
  );
}

function PlaybooksView({
  targetAgent,
  highlightedId,
  onOpenPath,
  onOpenWorkflows,
  onCopyKickoff,
  onCopyCli,
}: {
  targetAgent: TargetAgent;
  highlightedId: string | null;
  onOpenPath: (path: string) => void;
  onOpenWorkflows: () => void;
  onCopyKickoff: (title: string, prompt: string) => void;
  onCopyCli: (cmd: string, title: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<PlaybookCategory | "all">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categoryList = Object.keys(playbookCategoryLabels) as PlaybookCategory[];
  const countsByCategory = useMemo(() => {
    const counts: Record<PlaybookCategory, number> = {
      adversarial: 0,
      research: 0,
      engineering: 0,
      "audit-ops": 0,
      "learning-career": 0,
    };
    for (const pb of playbooks) counts[pb.category] += 1;
    return counts;
  }, []);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return playbooks.filter((pb) => {
      const matchesCat = categoryFilter === "all" || pb.category === categoryFilter;
      const matchesQ =
        !q ||
        `${pb.title} ${pb.signal} ${pb.summary} ${pb.decisionGate} ${playbookCategoryLabels[pb.category]} ${pb.steps.map((s) => s.label).join(" ")}`
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesQ;
    });
  }, [filter, categoryFilter]);

  function handleCopy(id: string, title: string, prompt: string) {
    onCopyKickoff(title, prompt);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 2000);
  }

  function handleCopyCli(id: string, title: string, cmd: string) {
    onCopyCli(cmd, title);
    const cliKey = `cli:${id}`;
    setCopiedId(cliKey);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === cliKey ? null : cur));
    }, 2000);
  }

  return (
    <div className="page-container">
      <div className="view-header">
        <div className="view-header-top">
          <div>
            <p className="eyebrow">Workflows</p>
            <h1>Playbooks</h1>
            <p className="view-lead">
              Click any step to read its canonical source file, or copy a
              portable kickoff prompt to run the full loop.
            </p>
          </div>
          <button className="btn-secondary" onClick={onOpenWorkflows}>
            <Workflow size={14} /> Workflows guide
          </button>
        </div>

        <WaterHorizon variant="subtle" />

        <div className="toolbar-stack">
          <div className="search-input-wrap" role="search">
            <Search size={16} aria-hidden="true" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find a task, debate pattern, skill, or agent…"
              aria-label="Filter playbooks"
            />
            {filter && (
              <button
                className="clear-input-btn"
                aria-label="Clear filter"
                onClick={() => setFilter("")}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div
            className="pill-row"
            role="group"
            aria-label="Filter playbooks by category"
          >
            <button
              aria-pressed={categoryFilter === "all"}
              className={`pill-btn ${categoryFilter === "all" ? "pill-active" : ""}`}
              onClick={() => setCategoryFilter("all")}
            >
              All <span>{playbooks.length}</span>
            </button>
            {categoryList.map((cat) => (
              <button
                key={cat}
                aria-pressed={categoryFilter === cat}
                className={`pill-btn ${categoryFilter === cat ? "pill-active" : ""}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {playbookCategoryLabels[cat]} <span>{countsByCategory[cat]}</span>
              </button>
            ))}
          </div>

          <p className="playbook-legend">
            <code>opt</code> = optional step · <code>alt</code> = interchangeable
            step · Kickoff prompts work standalone or with skills installed.
          </p>
        </div>
      </div>

      {visible.length ? (
        <div className="playbook-stack">
          {visible.map((pb) => {
            const pbCli = buildPlaybookCli(pb, toolkitRepoSlug, targetAgent);
            const pbSkillCount = getPlaybookSkillSlugs(pb).length;
            return (
            <section
              key={pb.id}
              id={`pb-${pb.id}`}
              className={`playbook-card ${highlightedId === pb.id ? "playbook-highlighted" : ""}`}
            >
              <div className="playbook-head">
                <div className="playbook-head-copy">
                  <span className="playbook-signal">
                    {playbookCategoryLabels[pb.category]} · {pb.signal}
                  </span>
                  <h2>{pb.title}</h2>
                  <p>{pb.summary}</p>
                </div>
                <div className="playbook-head-actions">
                  {pbCli && (
                    <button
                      type="button"
                      className="btn-subtle"
                      title={`Install ${pbSkillCount} skill${pbSkillCount === 1 ? "" : "s"} for ${targetAgent}`}
                      onClick={() => handleCopyCli(pb.id, pb.title, pbCli)}
                    >
                      {copiedId === `cli:${pb.id}` ? (
                        <Check size={13} />
                      ) : (
                        <Terminal size={13} />
                      )}
                      <span>
                        {copiedId === `cli:${pb.id}`
                          ? "CLI copied"
                          : `Copy CLI (${pbSkillCount})`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary playbook-copy-btn"
                    onClick={() => handleCopy(pb.id, pb.title, pb.kickoffPrompt)}
                  >
                    {copiedId === pb.id ? <Check size={14} /> : <Copy size={14} />}
                    <span>
                      {copiedId === pb.id ? "Copied" : "Copy kickoff prompt"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="playbook-flow" aria-label={`${pb.title} steps`}>
                {pb.steps.map((step, index) => (
                  <span
                    className="playbook-step-wrap"
                    key={`${pb.id}-${step.label}-${index}`}
                  >
                    <button
                      type="button"
                      className={`step-chip step-${step.kind} ${step.optional ? "step-optional" : ""}`}
                      onClick={() => step.path && onOpenPath(step.path)}
                      disabled={!step.path}
                    >
                      <span className="step-kind">{step.kind}</span>
                      <span>{step.label}</span>
                      {step.alternative && (
                        <span className="step-tag">alt</span>
                      )}
                      {step.optional && <span className="step-tag">opt</span>}
                    </button>
                    {index < pb.steps.length - 1 && (
                      <ArrowRight
                        size={12}
                        className="step-arrow"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                ))}
              </div>

              <div className="playbook-gate">
                <strong>Decision gate:</strong> {pb.decisionGate}
              </div>

              <div className="playbook-expanders">
                <details className="playbook-details">
                  <summary>Preview kickoff prompt</summary>
                  <div className="playbook-prompt-preview">
                    <div className="playbook-prompt-head">
                      <span>Replace highlighted tokens before pasting</span>
                      <button
                        type="button"
                        className="mini-action-btn"
                        onClick={() =>
                          handleCopy(pb.id, pb.title, pb.kickoffPrompt)
                        }
                      >
                        {copiedId === pb.id ? (
                          <Check size={11} />
                        ) : (
                          <Copy size={11} />
                        )}
                        <span>{copiedId === pb.id ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <pre>
                      <PromptWithPlaceholders prompt={pb.kickoffPrompt} />
                    </pre>
                  </div>
                </details>

                <details className="playbook-details">
                  <summary>Rules & model budget</summary>
                  <div className="playbook-details-body">
                    <div className="playbook-rules">
                      <span>Rules:</span>
                      {pb.rules.map((rulePath) => (
                        <button
                          key={rulePath}
                          type="button"
                          className="rule-chip"
                          onClick={() => onOpenPath(rulePath)}
                        >
                          {rulePath.replace("rules/", "").replace(".md", "")}
                        </button>
                      ))}
                    </div>
                    <p className="playbook-budget">
                      <strong>Model budget:</strong> {pb.modelBudget}
                    </p>
                  </div>
                </details>
              </div>
            </section>
            );
          })}
        </div>
      ) : (
        <div className="empty-panel">
          <Search size={20} />
          <h2>No playbooks match</h2>
          <p>Try a different keyword or reset the category filter.</p>
          <button
            className="btn-secondary"
            onClick={() => {
              setFilter("");
              setCategoryFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}

function InstallView({
  targetAgent,
  onTargetAgent,
  initialProfile,
  onOpenCatalogCategory,
  onCopyCommand,
}: {
  targetAgent: TargetAgent;
  onTargetAgent: (agent: TargetAgent) => void;
  initialProfile: string;
  onOpenCatalogCategory: (cat: CategoryId) => void;
  onCopyCommand: (command: string) => void;
}) {
  const allSkills = useMemo(
    () => catalog.filter((item) => item.category === "skills" && item.skillSlug),
    [],
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    skillProfiles[initialProfile]?.skills ?? skillProfiles.core?.skills ?? [],
  );
  const [activeProfile, setActiveProfile] = useState<string | null>(
    skillProfiles[initialProfile] ? initialProfile : "core",
  );
  const [scope, setScope] = useState<"global" | "project">("global");
  const [installMethod, setInstallMethod] = useState<"cli" | "manual">("cli");
  const [skillFilter, setSkillFilter] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (skillProfiles[initialProfile]) {
      setActiveProfile(initialProfile);
      setSelectedSkills([...skillProfiles[initialProfile].skills]);
      setCopied(false);
    }
  }, [initialProfile]);

  const visibleSkills = useMemo(() => {
    const q = skillFilter.trim().toLowerCase();
    if (!q) return allSkills;
    return allSkills.filter((item) =>
      `${item.skillSlug} ${item.title} ${item.description}`
        .toLowerCase()
        .includes(q),
    );
  }, [allSkills, skillFilter]);

  const domainGroups = useMemo(
    () => groupSkillsByDomain(visibleSkills),
    [visibleSkills],
  );

  function toggleSkill(slug: string) {
    setCopied(false);
    setActiveProfile(null);
    setSelectedSkills((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  function applyProfile(name: string) {
    setCopied(false);
    setActiveProfile(name);
    setSelectedSkills([...(skillProfiles[name]?.skills ?? [])]);
  }

  const command = useMemo(() => {
    if (!selectedSkills.length) return "# Select at least one skill below";
    if (installMethod === "manual") {
      const targetDir =
        scope === "global"
          ? targetAgent === "claude-code"
            ? "~/.claude/skills"
            : targetAgent === "cursor"
              ? "~/.cursor/skills"
              : targetAgent === "gemini"
                ? "~/.gemini/skills"
                : "~/.agents/skills"
          : ".agents/skills";
      const paths = selectedSkills.map((s) => `emiStack/skills/${s}`).join(" ");
      return [
        `git clone --depth 1 ${repository}.git`,
        `mkdir -p ${targetDir}`,
        `cp -R ${paths} ${targetDir}/`,
      ].join("\n");
    }
    const flags = selectedSkills.map((s) => `-s ${s}`).join(" ");
    const scopeFlag = scope === "global" ? " -g" : "";
    return `npx skills add ${toolkitRepoSlug}${scopeFlag} -a ${targetAgent} ${flags} -y`;
  }, [installMethod, selectedSkills, targetAgent, scope]);

  function handleCopy() {
    if (!selectedSkills.length) return;
    onCopyCommand(command);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="page-container">
      <div className="view-header">
        <div className="view-header-top">
          <div>
            <p className="eyebrow">Setup & CLI</p>
            <h1>Install skills</h1>
            <p className="view-lead">
              Start from a curated profile or toggle individual skills, then
              paste one command into your terminal.
            </p>
          </div>
          <span className="metric-counter">
            {String(selectedSkills.length).padStart(2, "0")}
            <small>selected</small>
          </span>
        </div>
      </div>

      <WaterHorizon variant="subtle" />

      <section className="install-dock">
        <div className="install-config-grid">
          <div className="install-group">
            <span className="install-label">Profiles</span>
            <div className="pill-row">
              {Object.entries(skillProfiles).map(([name, info]) => (
                <button
                  key={name}
                  type="button"
                  title={info.description}
                  aria-pressed={activeProfile === name}
                  className={`pill-btn ${activeProfile === name ? "pill-active" : ""}`}
                  onClick={() => applyProfile(name)}
                >
                  {name} <span>{info.skills.length}</span>
                </button>
              ))}
              <button
                type="button"
                className="pill-btn"
                onClick={() => {
                  setCopied(false);
                  setActiveProfile(null);
                  setSelectedSkills([]);
                }}
              >
                Clear
              </button>
            </div>
            {activeProfile && skillProfiles[activeProfile]?.description && (
              <p className="install-profile-desc">
                {skillProfiles[activeProfile].description}
              </p>
            )}
          </div>

          <div className="install-inline-groups">
            <div className="install-group">
              <span className="install-label">Target agent</span>
              <div className="segmented-mini">
                {TARGET_AGENTS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={targetAgent === a}
                    className={targetAgent === a ? "seg-active" : ""}
                    onClick={() => {
                      setCopied(false);
                      onTargetAgent(a);
                    }}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="install-group">
              <span className="install-label">Scope</span>
              <div className="segmented-mini">
                {(["global", "project"] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    aria-pressed={scope === sc}
                    className={scope === sc ? "seg-active" : ""}
                    onClick={() => {
                      setCopied(false);
                      setScope(sc);
                    }}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>

            <div className="install-group">
              <span className="install-label">Method</span>
              <div className="segmented-mini">
                {([
                  { id: "cli" as const, label: "CLI" },
                  { id: "manual" as const, label: "Manual" },
                ]).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={installMethod === m.id}
                    className={installMethod === m.id ? "seg-active" : ""}
                    onClick={() => {
                      setCopied(false);
                      setInstallMethod(m.id);
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="install-cmd-bar">
          <pre
            className={`install-cmd-code ${installMethod === "manual" ? "install-cmd-code-manual" : ""}`}
          >
            {command}
          </pre>
          <button
            type="button"
            className="btn-primary"
            onClick={handleCopy}
            disabled={!selectedSkills.length}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied" : "Copy command"}</span>
          </button>
        </div>

        <p className="install-non-skills-note">
          This installs <code>skills/</code> only. Looking for{" "}
          <button
            type="button"
            onClick={() => onOpenCatalogCategory("rules")}
          >
            Rules
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => onOpenCatalogCategory("agents")}
          >
            Agents
          </button>
          , or{" "}
          <button
            type="button"
            onClick={() => onOpenCatalogCategory("project-instructions")}
          >
            Project Instructions
          </button>
          ? Copy their Markdown directly from the Catalog.
        </p>
      </section>

      <div className="install-skills-toolbar">
        <div className="search-input-wrap" role="search">
          <Search size={15} aria-hidden="true" />
          <input
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            placeholder={`Filter ${allSkills.length} skills…`}
            aria-label="Filter skills to include"
          />
          {skillFilter && (
            <button
              className="clear-input-btn"
              aria-label="Clear filter"
              onClick={() => setSkillFilter("")}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="install-domain-sections">
        {domainGroups.map((group) => {
          const selectedInGroup = group.items.filter((i) =>
            selectedSkills.includes(i.skillSlug!),
          ).length;
          return (
            <section key={group.id} className="install-domain-group">
              <div className="install-domain-heading">
                <h2>{group.label}</h2>
                <span>
                  {selectedInGroup}/{group.items.length} selected
                </span>
              </div>
              <div className="bundle-grid">
                {group.items.map((item) => {
                  const slug = item.skillSlug!;
                  const checked = selectedSkills.includes(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      className={`bundle-card ${checked ? "bundle-card-selected" : ""}`}
                      onClick={() => toggleSkill(slug)}
                      aria-pressed={checked}
                    >
                      <span className="bundle-card-top">
                        <strong>{slug}</strong>
                        <span className="bundle-check" aria-hidden="true">
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                      </span>
                      <span className="bundle-card-desc">{item.description}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function GuidesView({
  activeGuide,
  onSelectGuide,
  content,
  error,
  onOpen,
  onOpenGuide,
  onJumpCategory,
  onOpenPlaybooks,
}: {
  activeGuide: GuidePath;
  onSelectGuide: (g: GuidePath) => void;
  content: string | null;
  error: string;
  onOpen: (item: CatalogItem) => void;
  onOpenGuide: (path: GuidePath, hash: string) => void;
  onJumpCategory: (category: CategoryId) => void;
  onOpenPlaybooks: () => void;
}) {
  const meta: Record<
    GuidePath,
    { label: string; title: string; subtitle: string }
  > = {
    "WORKFLOWS.md": {
      label: "Workflows",
      title: "Workflows guide",
      subtitle: "Scenario-based routes and copyable multi-step examples.",
    },
    "README.md": {
      label: "README",
      title: "Repository guide",
      subtitle: "How emiStack is organized, precedence rules, and adoption.",
    },
    "AGENTS.md": {
      label: "AGENTS.md",
      title: "AGENTS.md",
      subtitle: "Canonical operating rules for coding agents working inside emiStack.",
    },
  };

  const current = meta[activeGuide];

  return (
    <div className="page-container reading-container">
      <div className="guides-switcher-row">
        <div className="segmented-tabs" role="tablist" aria-label="Canonical guides">
          {(["WORKFLOWS.md", "README.md", "AGENTS.md"] as const).map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={activeGuide === g}
              className={activeGuide === g ? "seg-tab-active" : ""}
              onClick={() => onSelectGuide(g)}
            >
              {meta[g].label}
            </button>
          ))}
        </div>

        <a
          className="btn-ghost"
          href={githubUrl(activeGuide)}
          target="_blank"
          rel="noreferrer"
        >
          <Github size={14} /> View {activeGuide} <ArrowRight size={12} />
        </a>
      </div>

      <header className="reader-header guides-header">
        <h1>{current.title}</h1>
        <p className="reader-subtitle">{current.subtitle}</p>
      </header>

      <div className="reader-body">
        {content ? (
          <MarkdownDocument
            content={content}
            path={activeGuide}
            onOpen={onOpen}
            onOpenGuide={onOpenGuide}
            onJumpCategory={onJumpCategory}
            onOpenPlaybooks={onOpenPlaybooks}
          />
        ) : error ? (
          <div className="state-banner state-error" role="alert">
            <CircleHelp size={17} />
            <p>{error}</p>
            <a href={githubUrl(activeGuide)} target="_blank" rel="noreferrer">
              Open on GitHub
            </a>
          </div>
        ) : (
          <div className="state-banner" role="status">
            <span className="spinner" />
            <p>Loading {activeGuide}…</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
