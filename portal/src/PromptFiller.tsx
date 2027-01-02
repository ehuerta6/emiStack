import { useMemo, useState } from "react";
import { Check, Copy, SlidersHorizontal } from "lucide-react";
import {
  applyPromptVariables,
  extractUniquePlaceholders,
  splitPromptPlaceholders,
} from "./portalUtils";

export default function PromptFiller({
  prompt,
  onCopy,
  compact = false,
}: {
  prompt: string;
  onCopy: (filledPrompt: string) => void;
  compact?: boolean;
}) {
  const tokens = useMemo(() => extractUniquePlaceholders(prompt), [prompt]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const filledPrompt = useMemo(
    () => applyPromptVariables(prompt, values),
    [prompt, values],
  );
  const parts = useMemo(
    () => splitPromptPlaceholders(filledPrompt),
    [filledPrompt],
  );
  const filledCount = Object.values(values).filter((v) => v.trim()).length;

  function handleCopy() {
    onCopy(filledPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={`prompt-filler ${compact ? "prompt-filler-compact" : ""}`}>
      <div className="playbook-prompt-head">
        <span>
          {tokens.length > 0
            ? filledCount > 0
              ? `${filledCount}/${tokens.length} variables filled`
              : `${tokens.length} variable${tokens.length === 1 ? "" : "s"} to fill`
            : "Ready to paste"}
        </span>
        <div className="prompt-filler-head-actions">
          {tokens.length > 0 && (
            <button
              type="button"
              className={`mini-action-btn ${editing ? "mini-action-active" : ""}`}
              onClick={() => setEditing((v) => !v)}
            >
              <SlidersHorizontal size={11} />
              <span>{editing ? "Hide fields" : "Fill variables"}</span>
            </button>
          )}
          <button
            type="button"
            className="mini-action-btn"
            onClick={handleCopy}
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            <span>
              {copied
                ? "Copied"
                : filledCount > 0
                  ? "Copy filled"
                  : "Copy"}
            </span>
          </button>
        </div>
      </div>

      {editing && tokens.length > 0 && (
        <div className="prompt-vars-grid">
          {tokens.map((tok) => (
            <label key={tok} className="prompt-var-field">
              <span>{tok}</span>
              <input
                type="text"
                value={values[tok] ?? ""}
                placeholder={`Value for ${tok}`}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [tok]: e.target.value }))
                }
              />
            </label>
          ))}
        </div>
      )}

      <pre className={compact ? "starter-prompt-box" : "prompt-filler-pre"}>
        {parts.map((part, i) =>
          part.isPlaceholder ? (
            <button
              key={i}
              type="button"
              className="prompt-placeholder prompt-placeholder-btn"
              title="Click to fill variables"
              onClick={() => setEditing(true)}
            >
              {part.text}
            </button>
          ) : (
            part.text
          ),
        )}
      </pre>
    </div>
  );
}
