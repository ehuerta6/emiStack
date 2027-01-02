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

type TopSection = "overview" | "catalog" | "playbooks" | "install" | "guides";
type TargetAgent = "codex" | "claude-code" | "cursor" | "gemini";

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

const featuredPlaybookIds = [
  "idea-to-shipped",
  "multi-agent-debate-council",
  "bug-regression",
  "single-issue",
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

function CodeBlock({ children }: { children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const rawText = useMemo(() => nodeText(children).replace(/\n$/, ""), [children]);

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
      <pre className="code-block">{children}</pre>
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
    .replace(/^\s*# [^\r\n]+\r?\n+/, "");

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
  const headings = useMemo(() => extractHeadings(content), [content]);
  const articleRef = useRef<HTMLElement>(null);
  const [activeHeading, setActiveHeading] = useState(headings[0]?.id ?? "");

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

  useEffect(() => {
    function restoreAnchor() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      setActiveHeading(id);
      document.getElementById(id)?.scrollIntoView({
        behavior: "instant",
        block: "start",
      });
    }
    window.addEventListener("popstate", restoreAnchor);
    return () => window.removeEventListener("popstate", restoreAnchor);
  }, []);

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
            if (window.location.hash !== `#${heading.id}`)
              window.history.pushState(null, "", `#${heading.id}`);
            const section = document.getElementById(heading.id);
            const drawer = event.currentTarget.closest("details");
            if (drawer) drawer.open = false;
            section?.focus({ preventScroll: true });
            section?.scrollIntoView({
              behavior: "instant",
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
      {headings.length > 0 && (
        <aside className="document-toc" aria-label="On this page">
          <p>On this page</p>
          {links}
        </aside>
      )}
    </div>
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
  const toastTimer = useRef<number | undefined>(undefined);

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
    (next: TopSection, options?: { category?: CategoryId | "all"; guide?: GuidePath }) => {
      if (window.location.hash) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${window.location.search}`,
        );
      }
      selectionRequest.current += 1;
      setSection(next);
      setSelected(null);
      setSelectedContent(null);
      setContentError("");
      setMobileMenuOpen(false);
      if (options?.category !== undefined) setCatalogCategory(options.category);
      if (options?.guide) setActiveGuide(options.guide);
      if (next !== "playbooks") setHighlightedPlaybook(null);
      focusMain();
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [focusMain],
  );

  const openGuide = useCallback(
    (path: GuidePath, hash = "") => {
      pendingGuideAnchor.current = hash;
      navigateSection("guides", { guide: path });
      if (hash) {
        window.history.pushState({ guide: path }, "", `#${hash}`);
      }
    },
    [navigateSection],
  );

  const openItem = useCallback(
    async (item: CatalogItem) => {
      const requestId = ++selectionRequest.current;
      setSection("catalog");
      setCatalogCategory(item.category);
      setSelected(item);
      setSelectedContent(null);
      setContentError("");
      setMobileMenuOpen(false);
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
    [focusMain],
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

  // Global keyboard shortcuts: Cmd/Ctrl+K or "/" opens Command Palette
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
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [paletteOpen, mobileMenuOpen]);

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

  const navItems: Array<{ id: TopSection; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    { id: "catalog", label: "Catalog", count: catalog.length },
    { id: "playbooks", label: "Playbooks", count: playbooks.length },
    { id: "install", label: "Install" },
    { id: "guides", label: "Guides" },
  ];

  return (
    <div className="app-root">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <button
            className="brand-button"
            aria-label="emiStack home"
            onClick={() => navigateSection("overview")}
          >
            <img className="brand-mark" src="/emiStack/logo-mark.svg" alt="" />
          </button>

          <nav className="top-nav" aria-label="Primary navigation">
            {navItems.map((item) => {
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  className={`top-nav-link ${isActive ? "top-nav-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => navigateSection(item.id)}
                >
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="top-nav-count">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              className="cmd-trigger"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search emiStack (Command K or Slash)"
            >
              <Search size={14} aria-hidden="true" />
              <span className="cmd-trigger-label">Search</span>
              <kbd>⌘K</kbd>
            </button>

            <a
              className="header-icon-btn"
              href={repository}
              target="_blank"
              rel="noreferrer"
              aria-label="View emiStack on GitHub"
              title="GitHub repository"
            >
              <Github size={17} />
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
            <div className="mobile-sheet-label">CATALOG CATEGORIES</div>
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
            onOpenPlaybook={(id) => {
              setHighlightedPlaybook(id);
              setSection("playbooks");
            }}
            onOpenInstallProfile={(profile) => {
              setInstallProfile(profile);
              navigateSection("install");
            }}
            onOpenPalette={() => setPaletteOpen(true)}
          />
        )}

        {section === "catalog" && !selected && (
          <CatalogView
            category={catalogCategory}
            onCategory={setCatalogCategory}
            query={catalogQuery}
            onQuery={setCatalogQuery}
            onOpen={openItem}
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
              focusMain();
            }}
            onOpen={openItem}
            onOpenGuide={openGuide}
            onOpenPlaybook={(id) => {
              setHighlightedPlaybook(id);
              setSection("playbooks");
              setSelected(null);
            }}
            onCopyMarkdown={copyItemMarkdown}
            onCopyCli={copySkillCli}
          />
        )}

        {section === "playbooks" && (
          <PlaybooksView
            highlightedId={highlightedPlaybook}
            onOpenPath={openByPath}
            onOpenWorkflows={() => openGuide("WORKFLOWS.md")}
            onCopyKickoff={(title, prompt) =>
              void copyText(prompt, `Copied kickoff prompt · ${title}`)
            }
          />
        )}

        {section === "install" && (
          <InstallView
            targetAgent={targetAgent}
            onTargetAgent={setTargetAgent}
            initialProfile={installProfile}
            onOpenCatalogCategory={(cat) => navigateSection("catalog", { category: cat })}
            onCopyCommand={(cmd) => void copyText(cmd, "Install command copied")}
          />
        )}

        {section === "guides" && (
          <GuidesView
            activeGuide={activeGuide}
            onSelectGuide={(g) => setActiveGuide(g)}
            content={guideContents[activeGuide] ?? null}
            error={guideError}
            onOpen={openItem}
            onOpenGuide={openGuide}
            onJumpCategory={(cat) => navigateSection("catalog", { category: cat })}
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

      <CommandPalette
        open={paletteOpen}
        targetAgent={targetAgent}
        onClose={() => setPaletteOpen(false)}
        onSelectCatalogItem={(item) => void openItem(item)}
        onSelectPlaybook={(id) => {
          setHighlightedPlaybook(id);
          setSection("playbooks");
          setSelected(null);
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
  onOpenPlaybook,
  onOpenInstallProfile,
  onOpenPalette,
}: {
  targetAgent: TargetAgent;
  onTargetAgent: (agent: TargetAgent) => void;
  onNavigate: (
    next: TopSection,
    options?: { category?: CategoryId | "all"; guide?: GuidePath },
  ) => void;
  onCopyText: (text: string, label: string) => Promise<void>;
  onOpenPlaybook: (id: string) => void;
  onOpenInstallProfile: (profile: string) => void;
  onOpenPalette: () => void;
}) {
  const [copiedQuick, setCopiedQuick] = useState(false);

  const coreSkills = skillProfiles.core?.skills ?? [];
  const quickCommand = useMemo(() => {
    const flags = coreSkills.map((s) => `-s ${s}`).join(" ");
    return `npx skills add ${toolkitRepoSlug} -g -a ${targetAgent} ${flags} -y`;
  }, [coreSkills, targetAgent]);

  const featuredPlaybooks = useMemo(
    () =>
      featuredPlaybookIds
        .map((id) => playbooks.find((p) => p.id === id))
        .filter((p): p is (typeof playbooks)[number] => Boolean(p)),
    [],
  );

  async function handleQuickCopy() {
    await onCopyText(quickCommand, `Copied core ${targetAgent} install command`);
    setCopiedQuick(true);
    window.setTimeout(() => setCopiedQuick(false), 1800);
  }

  return (
    <div className="page-container overview-container">
      <section className="hero-block">
        <div className="hero-copy">
          <p className="eyebrow">
            EMISTACK · {catalog.length} MODULES · {playbooks.length} PLAYBOOKS
          </p>
          <h1>Reusable workflows for shipping with AI.</h1>
          <p className="hero-lead">
            A calm, canonical toolkit of skills, agents, rules, templates, and
            end-to-end playbooks. Find what fits the task, copy it in one click,
            and get back to building.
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
              <span>Build install bundle</span>
            </button>
            <button className="btn-ghost" onClick={onOpenPalette}>
              <Search size={14} />
              <span>Quick search</span>
              <kbd>⌘K</kbd>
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
          <div className="segmented-mini" role="group" aria-label="Target agent">
            {(["codex", "claude-code", "cursor", "gemini"] as const).map((a) => (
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
        <div className="quickstart-cmd-row">
          <code className="quickstart-code">{quickCommand}</code>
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
            <h2>Start by goal</h2>
            <p>New to emiStack? Pick what you are trying to do right now.</p>
          </div>
        </div>

        <div className="goal-grid">
          <button
            type="button"
            className="goal-card"
            onClick={() => onOpenInstallProfile("core")}
          >
            <span className="goal-kicker">FIRST-TIME SETUP</span>
            <h3>Adopt the core setup</h3>
            <p>
              Install the 6 daily-driver skills for GitHub flow, planning,
              debugging, and PR review.
            </p>
            <span className="goal-cta">
              Open core bundle <ArrowRight size={13} />
            </span>
          </button>

          <button
            type="button"
            className="goal-card"
            onClick={() => onOpenPlaybook("idea-to-shipped")}
          >
            <span className="goal-kicker">FEATURE DELIVERY</span>
            <h3>Go from idea to shipped</h3>
            <p>
              Pressure-test requirements, write an implementation plan, build in
              small commits, and ship a clean PR.
            </p>
            <span className="goal-cta">
              Inspect playbook <ArrowRight size={13} />
            </span>
          </button>

          <button
            type="button"
            className="goal-card"
            onClick={() => onOpenPlaybook("bug-regression")}
          >
            <span className="goal-kicker">DEBUGGING</span>
            <h3>Debug a stubborn bug</h3>
            <p>
              Reproduce first, isolate the root cause with evidence, and lock in
              a regression test before fixing.
            </p>
            <span className="goal-cta">
              Inspect playbook <ArrowRight size={13} />
            </span>
          </button>

          <button
            type="button"
            className="goal-card"
            onClick={() => onOpenInstallProfile("review")}
          >
            <span className="goal-kicker">CODE QUALITY</span>
            <h3>Strict PR review & audit</h3>
            <p>
              Load the 5-skill review profile for diff triage, security checks,
              and documentation sync.
            </p>
            <span className="goal-cta">
              Open review bundle <ArrowRight size={13} />
            </span>
          </button>
        </div>
      </section>

      <section className="overview-section">
        <div className="section-bar">
          <div>
            <h2>Start from a playbook</h2>
            <p>High-frequency recipes with ready-to-paste kickoff prompts.</p>
          </div>
          <button
            className="section-link"
            onClick={() => onNavigate("playbooks")}
          >
            All {playbooks.length} playbooks <ArrowRight size={14} />
          </button>
        </div>

        <div className="featured-playbooks-grid">
          {featuredPlaybooks.map((pb) => (
            <article key={pb.id} className="featured-pb-card">
              <div className="featured-pb-meta">
                <span>{playbookCategoryLabels[pb.category]}</span>
                <span>{pb.steps.length} steps</span>
              </div>
              <h3>{pb.title}</h3>
              <p>{pb.summary}</p>
              <div className="featured-pb-actions">
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() =>
                    void onCopyText(
                      pb.kickoffPrompt,
                      `Copied kickoff prompt · ${pb.title}`,
                    )
                  }
                >
                  <Copy size={13} /> Copy prompt
                </button>
                <button
                  type="button"
                  className="btn-link-quiet"
                  onClick={() => onOpenPlaybook(pb.id)}
                >
                  Inspect route <ArrowRight size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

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
            return (
              <button
                key={cat}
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
            );
          })}
        </div>
      </section>
    </div>
  );
}

function CatalogView({
  category,
  onCategory,
  query,
  onQuery,
  onOpen,
  onCopyMarkdown,
  onCopyCli,
}: {
  category: CategoryId | "all";
  onCategory: (cat: CategoryId | "all") => void;
  query: string;
  onQuery: (q: string) => void;
  onOpen: (item: CatalogItem) => void;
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

  return (
    <div className="page-container">
      <div className="view-header">
        <div className="view-header-top">
          <div>
            <p className="eyebrow">CATALOG</p>
            <h1>
              {category === "all" ? "All components" : categoryTitles[category]}
            </h1>
            <p className="view-lead">
              {category === "all"
                ? "Skills, agents, rules, templates, and project instructions. Click to read or copy directly."
                : categorySummaries[category]}
            </p>
          </div>
          <span className="metric-counter">
            {String(items.length).padStart(2, "0")}
            <small>items</small>
          </span>
        </div>

        <div className="toolbar-stack">
          <div className="search-input-wrap" role="search">
            <Search size={16} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder={`Filter ${category === "all" ? "all components" : categoryTitles[category].toLowerCase()} by name, topic, or path…`}
              aria-label="Filter catalog"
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

          <div className="pill-row" role="tablist" aria-label="Catalog categories">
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

      {items.length ? (
        <div className="catalog-list">
          {items.map((item) => {
            const Icon = categoryIcons[item.category];
            return (
              <div
                key={item.id}
                className="catalog-item-card"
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
                <div className="catalog-item-head">
                  <span className="catalog-item-badge">
                    <Icon size={13} aria-hidden="true" />
                    {categoryTitles[item.category]}
                  </span>
                  <span className="catalog-item-path">{item.path}</span>
                </div>
                <h2 className="catalog-item-title">{item.title}</h2>
                <p className="catalog-item-desc">{item.description}</p>
                <div className="catalog-item-foot">
                  <span className="catalog-item-read">
                    Read <ArrowRight size={13} />
                  </span>
                  <div className="catalog-item-quick">
                    {item.skillSlug && (
                      <button
                        type="button"
                        className="mini-action-btn"
                        title={`Copy npx skills add for ${item.skillSlug}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopyCli(item.skillSlug!);
                        }}
                      >
                        <Terminal size={12} /> CLI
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
                      <Copy size={12} /> MD
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-panel">
          <Search size={20} />
          <h2>No matching items</h2>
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

      <div className="catalog-source-note">
        <FileCode2 size={14} aria-hidden="true" />
        <span>
          Generated directly from canonical Markdown files in the repository.
        </span>
      </div>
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
    </div>
  );
}

function PlaybooksView({
  highlightedId,
  onOpenPath,
  onOpenWorkflows,
  onCopyKickoff,
}: {
  highlightedId: string | null;
  onOpenPath: (path: string) => void;
  onOpenWorkflows: () => void;
  onCopyKickoff: (title: string, prompt: string) => void;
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

  return (
    <div className="page-container">
      <div className="view-header">
        <div className="view-header-top">
          <div>
            <p className="eyebrow">WORKFLOW PLAYBOOKS</p>
            <h1>End-to-end recipes.</h1>
            <p className="view-lead">
              Click any step to read its canonical source file, or copy a
              portable kickoff prompt to start the full loop in one paste.
            </p>
          </div>
          <button className="btn-secondary" onClick={onOpenWorkflows}>
            <Workflow size={14} /> Workflows guide
          </button>
        </div>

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
          {visible.map((pb) => (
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
                    <pre>{pb.kickoffPrompt}</pre>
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
          ))}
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
    const flags = selectedSkills.map((s) => `-s ${s}`).join(" ");
    const scopeFlag = scope === "global" ? " -g" : "";
    return `npx skills add ${toolkitRepoSlug}${scopeFlag} -a ${targetAgent} ${flags} -y`;
  }, [selectedSkills, targetAgent, scope]);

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
            <p className="eyebrow">SETUP & CLI</p>
            <h1>Install bundle builder.</h1>
            <p className="view-lead">
              Start from a curated profile or pick individual skills, then paste
              one command into your terminal.
            </p>
          </div>
          <span className="metric-counter">
            {String(selectedSkills.length).padStart(2, "0")}
            <small>selected</small>
          </span>
        </div>
      </div>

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
                {(["codex", "claude-code", "cursor", "gemini"] as const).map(
                  (a) => (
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
                  ),
                )}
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
          </div>
        </div>

        <div className="install-cmd-bar">
          <pre className="install-cmd-code">{command}</pre>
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
          This CLI installs <code>skills/</code> only. Looking for{" "}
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

      <div className="bundle-grid">
        {visibleSkills.map((item) => {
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
