import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, Plus, Terminal, X } from "lucide-react";
import { categoryTitles, loadMarkdown, type CatalogItem } from "./content";
import { estimateReadingStats, type TargetAgent } from "./portalUtils";

export default function QuickPeekDrawer({
  item,
  targetAgent,
  inCart,
  onClose,
  onOpenFull,
  onToggleCart,
  onCopyMarkdown,
  onCopyCli,
}: {
  item: CatalogItem | null;
  targetAgent: TargetAgent;
  inCart: boolean;
  onClose: () => void;
  onOpenFull: (item: CatalogItem) => void;
  onToggleCart: (slug: string) => void;
  onCopyMarkdown: (item: CatalogItem) => void;
  onCopyCli: (slug: string) => void;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!item) return;
    let active = true;
    setLoading(true);
    setContent(null);
    loadMarkdown(item)
      .then((md) => {
        if (active) {
          setContent(md);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const stats = content ? estimateReadingStats(content) : null;
  const excerpt = content
    ? content
        .replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, "")
        .trim()
        .split(/\r?\n/)
        .slice(0, 42)
        .join("\n")
    : "";

  return (
    <div className="peek-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="peek-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Quick preview: ${item.title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="peek-head">
          <div>
            <p className="eyebrow">
              {categoryTitles[item.category]}
              {stats ? ` · ~${stats.minutes} min · ${stats.lines} lines` : ""}
            </p>
            <h2>{item.title}</h2>
            <p className="peek-path">{item.path}</p>
          </div>
          <button
            type="button"
            className="header-icon-btn"
            aria-label="Close quick preview"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>

        <p className="peek-desc">{item.description}</p>

        <div className="peek-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onClose();
              onOpenFull(item);
            }}
          >
            <span>Open full page</span>
            <ArrowRight size={14} />
          </button>
          {item.skillSlug && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onToggleCart(item.skillSlug!)}
            >
              {inCart ? <Check size={14} /> : <Plus size={14} />}
              <span>{inCart ? "In Install" : "Add to Install"}</span>
            </button>
          )}
          {item.skillSlug && (
            <button
              type="button"
              className="btn-subtle"
              onClick={() => onCopyCli(item.skillSlug!)}
            >
              <Terminal size={13} />
              <span>Copy {targetAgent} CLI</span>
            </button>
          )}
          <button
            type="button"
            className="btn-subtle"
            onClick={() => onCopyMarkdown(item)}
          >
            <Copy size={13} />
            <span>Copy MD</span>
          </button>
        </div>

        <div className="peek-body">
          {loading ? (
            <div className="state-banner">
              <span className="spinner" />
              <p>Loading canonical preview…</p>
            </div>
          ) : (
            <pre className="peek-code">{excerpt}</pre>
          )}
        </div>
      </aside>
    </div>
  );
}
