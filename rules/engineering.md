# Engineering

Stable implementation rules for software engineering work.

## Before editing

Inspect:

- the relevant code;
- the current flow;
- related tests;
- project conventions;
- applicable requirements.

Understand the smallest correct change before writing code.

## Scope

Define the minimum valuable product per feature as the smallest end-to-end outcome that satisfies the confirmed need. Check project evidence for users, scale, permissions and risks that affect the design. State and verify material assumptions. Ask about unresolved choices that change the outcome.

Keep authorized CRUD flows direct. Require a concrete product, data or risk reason for recovery features, historical edit locks or append-only corrections. Before deleting related records, verify ownership, retention and recovery needs. A confirmation can prevent accidental clicks but cannot establish authorization or data integrity.

Do not bundle:

- speculative features;
- unrelated refactors;
- cleanup with no connection to the task;
- architecture for hypothetical future requirements.

Keep unrelated findings and future improvements separate from delivery.

## Simplicity

Prefer:

- direct code;
- explicit behavior;
- descriptive function, variable and type names without unexplained abbreviations;
- existing project patterns;
- focused responsibilities and control flow a reader can follow without explanatory narration.

Avoid premature:

- factories;
- service layers;
- generic managers;
- wrappers;
- abstraction hierarchies;
- dependencies;
- extensibility.

Split responsibilities when doing so makes behavior easier to understand or change. Readable duplication can be better than the wrong abstraction.

Before adding code, choose the first option that fully meets the requirement:

1. Skip behavior that is not needed.
2. Reuse existing project code and patterns.
3. Prefer platform features or the standard library.
4. Reuse installed dependencies when appropriate.
5. Write the smallest complete, readable implementation.

Optimize for the smallest complete change, not the fewest lines. Never sacrifice required behavior, validation, error handling, security, or relevant tests.

## Architecture

Use the existing architecture unless the requirement gives a concrete reason to change it.

Introduce a new abstraction only when it removes real complexity or represents a real variation in the system.

Do not redesign adjacent systems while implementing a focused task.

For meaningful changes, challenge incidental complexity: can the same behavior be expressed by deleting branches, unnecessary modes, indirection, or redundant layers? Watch for conditionals scattered across unrelated paths, feature logic in shared modules, unclear type boundaries, and non-atomic updates. Favor a clear structural correction when supported by a concrete maintenance or correctness gain; do not force abstraction or refactoring based on style or file length alone.

## State and behavior

Represent meaningful product state explicitly.

Do not replace real states with incidental UI or implementation state when doing so hides domain behavior.

Handle expected failure states intentionally.

## Errors

Do not hide failures with:

- broad catch-all handling;
- arbitrary fallback values;
- fake success states;
- silent error swallowing.

Expose actionable failures at the appropriate boundary.

## Comments

Comments should explain:

- why a decision exists;
- invariants;
- external constraints;
- non-obvious tradeoffs;
- intentional workarounds.

Do not narrate obvious code.

Delete dead code instead of commenting it out.

## Dependencies

Reuse installed dependencies when appropriate.

Add a dependency only when it provides enough value to justify:

- maintenance;
- security surface;
- bundle or runtime cost;
- lock-in.

## Completion

Passing automated checks does not make an implementation correct if it solves the wrong product problem.

Requirements, behavior, verification, and scope all matter.
