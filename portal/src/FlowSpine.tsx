import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { MAIN_FLOW_SPINE } from "./portalUtils";

export default function FlowSpine({
  onOpenPath,
}: {
  onOpenPath: (path: string) => void;
}) {
  const [hoveredSlug, setHoveredSlug] = useState<string>(MAIN_FLOW_SPINE[0].slug);
  const activeStep =
    MAIN_FLOW_SPINE.find((s) => s.slug === hoveredSlug) ?? MAIN_FLOW_SPINE[0];

  return (
    <section className="flow-spine-card" aria-label="Main idea to ship flow">
      <div className="flow-spine-head">
        <span className="flow-spine-kicker">IDEA → SHIP SPINE</span>
        <span className="flow-spine-hint">
          Hover a stage to inspect its handoff · click to open
        </span>
      </div>

      <div className="flow-spine-track" role="list">
        {MAIN_FLOW_SPINE.map((step, idx) => {
          const isActive = step.slug === activeStep.slug;
          return (
            <div key={step.slug} className="flow-spine-node-wrap" role="listitem">
              <button
                type="button"
                className={`flow-spine-node ${isActive ? "flow-spine-node-active" : ""}`}
                onMouseEnter={() => setHoveredSlug(step.slug)}
                onFocus={() => setHoveredSlug(step.slug)}
                onClick={() => onOpenPath(step.path)}
              >
                <span className="flow-spine-num">{step.num}</span>
                <span className="flow-spine-label">{step.label}</span>
              </button>
              {idx < MAIN_FLOW_SPINE.length - 1 && (
                <svg
                  className="flow-spine-connector"
                  width="22"
                  height="12"
                  viewBox="0 0 22 12"
                  aria-hidden="true"
                >
                  <line
                    x1="0"
                    y1="6"
                    x2="16"
                    y2="6"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="3 3"
                  />
                  <polyline
                    points="13,2.5 17.5,6 13,9.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
          );
        })}
      </div>

      <div className="flow-spine-detail">
        <code>/{activeStep.slug}</code>
        <span>{activeStep.produces}</span>
        <button
          type="button"
          className="btn-link-quiet flow-spine-open"
          onClick={() => onOpenPath(activeStep.path)}
        >
          Open <ArrowRight size={12} />
        </button>
      </div>
    </section>
  );
}
