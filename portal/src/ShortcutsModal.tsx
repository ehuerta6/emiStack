import { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

export default function ShortcutsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="palette-backdrop" role="presentation" onClick={onClose}>
      <div
        className="shortcuts-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shortcuts-head">
          <div className="shortcuts-title">
            <Keyboard size={16} aria-hidden="true" />
            <h2>Keyboard shortcuts</h2>
          </div>
          <button
            type="button"
            className="header-icon-btn"
            aria-label="Close shortcuts"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="shortcuts-grid">
          <div className="shortcuts-col">
            <p className="shortcuts-col-label">NAVIGATION</p>
            <div className="shortcut-row">
              <span>Quick search</span>
              <span className="shortcut-keys">
                <kbd>⌘K</kbd> or <kbd>/</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Go to Overview</span>
              <span className="shortcut-keys">
                <kbd>g</kbd> <kbd>o</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Go to Explore</span>
              <span className="shortcut-keys">
                <kbd>g</kbd> <kbd>e</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Go to Playbooks</span>
              <span className="shortcut-keys">
                <kbd>g</kbd> <kbd>p</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Go to Install</span>
              <span className="shortcut-keys">
                <kbd>g</kbd> <kbd>i</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Go to Guides</span>
              <span className="shortcut-keys">
                <kbd>g</kbd> <kbd>g</kbd>
              </span>
            </div>
          </div>

          <div className="shortcuts-col">
            <p className="shortcuts-col-label">WORKSPACE & PALETTE</p>
            <div className="shortcut-row">
              <span>Collapse / expand sidebar</span>
              <span className="shortcut-keys">
                <kbd>[</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Filter skills only in ⌘K</span>
              <span className="shortcut-keys">
                <kbd>/</kbd> prefix
              </span>
            </div>
            <div className="shortcut-row">
              <span>Quick actions in ⌘K</span>
              <span className="shortcut-keys">
                <kbd>&gt;</kbd> prefix
              </span>
            </div>
            <div className="shortcut-row">
              <span>Switch workflow rail</span>
              <span className="shortcut-keys">
                <kbd>↑</kbd> <kbd>↓</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Show this cheat sheet</span>
              <span className="shortcut-keys">
                <kbd>?</kbd>
              </span>
            </div>
            <div className="shortcut-row">
              <span>Close active dialog</span>
              <span className="shortcut-keys">
                <kbd>ESC</kbd>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
