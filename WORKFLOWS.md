# Workflows

Adapt the example prompts below to your project. The booking and search scenarios are fictional.

These routes are suggestions, not a required sequence. Use only the steps that help with the task. For a single reusable workflow, load its skill; for durable multi-chat context, start from a Project Instruction preset.

A project may move from discovery to decisions, planning, GitHub Issues, implementation, verification, and pull requests as needed. `docs/` describes verified behavior; existing decision records preserve durable approved intent and context when useful. Retrospectives may improve later workflows. These are connected routes, not required stages for every change.

## Scope-first engineering

Use these five steps within the route you choose. For a clear, small fix, inspect the affected path, make the change and check the result directly. Skip separate reports, interviews and retrospectives when they add no value.

1. **Align the outcome.** Identify who needs what, the scope boundary and an observable sign of success. If unclear, summarize in plain language and ask only about consequential product choices the project cannot answer. Use `product-grill` for product discovery, `grill-me` for joint technical decisions and `to-spec` when a durable spec helps.
2. **Inspect the project.** Trace the issue or spec through relevant instructions, existing flows, architecture and tests. Check what already exists before proposing infrastructure. Use `ai-config-builder` for configuration adoption only when that is part of the task.
3. **Choose the smallest complete change.** Follow the [engineering rules](rules/engineering.md). Use `implement-issue` for an approved issue. Keep one user outcome across reviewable increments. Surface optional improvements separately with their tradeoffs.
4. **Verify the outcome.** Use `debug-with-evidence` to reproduce a bug, then repeat the same steps to confirm the fix. With `verify-change` or project checks, test affected business rules and invariants, drive changed UI journeys through the real interface, or compare performance before and after under equivalent conditions. Report gaps separately from observed results.
5. **Learn from use.** After meaningful work, use `retro` to identify avoided scope, errors, rework, friction and remaining uncertainty. Keep local decisions in the project. Propose reusable improvements with evidence for review before adoption.

## Router

Choose the route that matches the work in front of you. These are independent entry points; the diagram does not prescribe a lifecycle or require moving through every route. The detailed guidance below remains the source of truth if Mermaid is unavailable.

```mermaid
flowchart TD
  need{"What do you need now?"}
  need -->|Assess an idea| viability["Project viability"]
  need -->|Start a defined product| product["Product defined, project not started"]
  need -->|Implement an approved issue| implement["One approved issue"]
  need -->|Debug a bug| debug["Bug"]
  need -->|Adopt emiStack| adoption["Existing project adoption"]
  need -->|Review existing setup| maintenance["Existing project maintenance"]
```

Use the matching section below for the complete steps, links, and boundaries. None of the branches requires the others.

| If you're... | Go to |
| --- | --- |
| Unsure whether an idea is worth building | [Project viability](#project-viability) |
| Starting with an idea | [Only an idea](#only-an-idea) |
| Planning a product that has not started | [Product defined, project not started](#product-defined-project-not-started) |
| Setting up AI in an empty repo | [Empty repo needs minimal AI setup](#empty-repo-needs-minimal-ai-setup) |
| Adopting configuration into an existing project | [Existing project adoption](#existing-project-adoption) |
| Reviewing configuration that's already in use | [Existing project maintenance](#existing-project-maintenance) |
| Finding approved decisions | [Project context](#project-context) |
| Understanding and practicing concepts from completed AI-assisted work | [Teach a completed change](#teach-a-completed-change) |
| Creating, cleaning, or reviewing personal learning notes | [Personal learning notes](#personal-learning-notes) |
| Creating a multi-chat workspace | [New ChatGPT or Claude Project](#new-chatgpt-or-claude-project) |
| Researching or comparing options | [Research and comparison](#research-and-comparison) |
| Clarifying a feature | [Feature is still unclear](#feature-is-still-unclear) |
| Working from an approved spec | [Feature already has an approved spec](#feature-already-has-an-approved-spec) |
| Implementing one issue | [One approved issue](#one-approved-issue) |
| Coordinating related issues | [Several related issues](#several-related-issues) |
| Debugging a bug | [Bug](#bug) |
| Improving tests | [Testing](#testing) |
| Creating repeatable real-app verification | [Application verification](#application-verification) |
| Maintaining existing verification instructions | [Verification maintenance](#verification-maintenance) |
| Getting an independent review | [Independent review](#independent-review) |
| Preparing a commit, PR, or merge | [Git and GitHub delivery](#git-and-github-delivery) |
| Handing work to another chat or agent | [Continue work elsewhere](#continue-work-elsewhere) |
| Creating reusable AI configuration | [Need new AI configuration](#need-new-ai-configuration) |
| Improving an existing workflow | [Workflow improvement](#workflow-improvement) |

## Project viability

Use [project-viability](skills/project-viability/SKILL.md) when the open question is whether a problem warrants new software. Compare building with simpler options and conclude BUILD, VALIDATE FIRST, or DON'T BUILD. Skip this step if the decision is settled. For complex decisions that need independent debate, use `adversarial-discovery`.

```text
Use project-viability. Our club misses room bookings twice a month.
Compare building a booking app with using our shared calendar.
What could we test at the next meeting before committing to a build?
```

## Only an idea

If the value of building is still in doubt, start with [project viability](#project-viability). Otherwise go directly to discovery.

Use `product-grill` when outcomes, users, scope, or product behavior need clarification and the user should not have to make technical design choices. Use `grill-me` when the user wants to resolve product and technical decisions together and is comfortable with those decisions.

Flow:

product-grill or grill-me, as appropriate
→ optionally prototype for an unresolved concrete design question
→ to-spec
→ ai-config-builder adopt when the project is defined
→ to-issues when implementation is ready

Do not select stack-specific configuration before decisions justify it.


## Product defined, project not started

Use when the desired product is understood but implementation has not begun.

Flow:

product-grill or grill-me, as appropriate, when meaningful ambiguity remains
→ optionally prototype for an unresolved concrete design question
→ to-spec
→ spec-reviewer when useful
→ ai-config-builder adopt
→ to-issues


## Empty repo needs minimal AI setup

Ask for a plan before installing anything.

> Use ai-config-builder bootstrap. Inspect this repo and my available configuration. Show what to add, reuse, adapt or skip, where each item belongs and which loading checks you can verify.

For an empty repo with Codex and no chosen stack, propose a local `AGENTS.md` with source precedence and a rule to report unverified checks. Reuse a global `verify-change` if available. Skip specialist agents and stack workflows until the first task warrants them. Check instruction loading in a fresh session. Use product discovery separately if the goal is unclear.

## Existing project adoption

Use `ai-config-builder adopt` directly or when bootstrap finds existing configuration. Inspect local and shared configuration first. Preserve local behavior. Present ADD, KEEP EXISTING, REPLACE or SKIP for each item and get explicit approval before replacing anything.

For example, a TypeScript repo may already document `npm test` and have a global `review-pr` skill. Keep both, add a local pointer to the team’s review rules if needed and skip duplicate skill copies. For independent review, verify that a selected Codex agent definition points to an accessible role and the client can use it. A TOML file alone establishes only presence.

Follow the [selection checks](skills/ai-config-builder/SKILL.md#bootstrap-and-adopt-checks) and preview [setup operations](setup/README.md) from a checkout. Record which paths resolved, what the client discovered, what ran and what remains unverified. New configuration starts in testing.

## Project context

Read the project's instructions and follow links to relevant specifications, decisions and issue history. Distinguish approved plans from verified behavior. Update the existing source when a decision changes and link its approval. Preserve local conventions and ask before replacing instructions.

## Teach a completed change

Use [teaching](skills/teaching/SKILL.md) (testing) for a read-only walkthrough of completed work. It uses the current session by default. To focus the walkthrough, include an issue, PR, commit range, or agent report.

In Codex, invoke the installed skill with `$teaching`. In Claude Code, invoke the installed skill with `/teaching`. In a client that can read the skill file, explicitly ask it to use `skills/teaching/SKILL.md`.

Use [retro](skills/retro/SKILL.md) to improve the AI workflow, [mentor](agents/mentor.md) to learn during implementation, [learning-notes](skills/learning-notes/SKILL.md) to maintain notes, and [learning-coach](project-instructions/learning-coach.md) for ongoing roadmap-based study.

## Personal learning notes

Use [learning-notes](skills/learning-notes/SKILL.md) for requested work on personal study notes in an authorized local Markdown workspace, including notes opened in Obsidian. For teaching, practice, and learning progression, follow the relevant learning Project Instructions, such as [learning-coach](project-instructions/learning-coach.md).


## Existing project maintenance

Use when a project already has AI configuration and it may have drifted.

**Flow:** [project-audit](skills/project-audit/SKILL.md)

**Audit for:**

- stale configuration;
- duplication;
- conflicts;
- missing reusable configuration;
- reusable behavior that belongs in emiStack.

For installed global Codex skills, inspect them with `npx skills ls -g` and update copies on demand with `npx skills update -g`. GitHub pushes do not synchronize them automatically. Update a local emiStack checkout with Git separately; shared rule references and custom agent TOML files are not updated by the skills CLI. Remove local duplicates only after confirming they do not contain project-specific adaptations.


## New ChatGPT or Claude Project

Use a specialized Project Instruction preset when one clearly fits.

Available presets include:

- resume-reviews;
- learning-coach;
- TRACE;
- interview-prep;
- software-engineering-project;
- course-companion.

Use [TRACE](project-instructions/TRACE.md) for an adaptive five-stage cycle across subjects, with Learn, Review, and Exam modes. Use [learning-coach](project-instructions/learning-coach.md) when roadmap-driven technical progression, implementation, debugging, and multi-chat continuity are central.

If no specialized preset fits, start from:

project-base

Then:

preset or project-base
→ tune using current sources, context, and handoff when available
→ remove irrelevant generic behavior
→ produce final Project Instructions

Keep the complete paste-ready instructions within 8,000 characters, or a lower limit specified by the target platform. Use `ai-config-builder` to count the final text before delivery; the cap applies to every preset.

Do not blindly paste the reusable preset as the final instructions.


## Research and comparison

Use [research-and-compare](skills/research-and-compare/SKILL.md) when a decision needs external evidence or a structured comparison. Include constraints that could rule out an option. For work across multiple chats, adapt the [research workspace](project-instructions/research-workspace.md) to your sources and question.

```text
Use research-and-compare to compare our current Markdown search with a
prebuilt search index. The portal must stay usable on static hosting.
Check our code and primary sources. What would we need to measure before
switching?
```

## Feature is still unclear

Use `product-grill` to discover and challenge product requirements when the user should not be asked to choose technical internals. Use `grill-me` when product and technical decisions are both in scope for a user who is comfortable resolving them. Both should produce clarified decisions for `to-spec`, not implementation.

If a concrete design uncertainty is easier to test than discuss, use `prototype` to compare isolated UI or logic alternatives. Skip it when discussion resolves the question. Prototypes are temporary and do not automatically become production code.

For a consequential **bounded decision** with meaningful competing options or uncertainty, optionally use `adversarial-discovery` to coordinate independent analysis, selective structured debate, and evidence-based synthesis. For a product or major feature that needs its **complete design phase** coordinated, optionally use `adversarial-design`; it selectively reuses `adversarial-discovery` and existing research, prototyping, specification, and review skills. For simpler discovery, use `product-grill` for product questions or `grill-me` when the user is resolving product and technical questions together. Both adversarial skills are experimental testing workflows, not mandatory steps for every project, and proposals remain subject to explicit user approval.

Flow:

product-grill or grill-me, as appropriate
→ optionally prototype for an unresolved concrete design question
→ to-spec
→ spec-reviewer when useful
→ to-issues

Use [product-grill](skills/product-grill/SKILL.md) to resolve who can act before settling on an implementation.

```text
Use product-grill to clarify shared room bookings. Check our existing
rules first. Ask who can cancel a booking and what happens when two
members request the same slot. Keep open questions separate from decisions.
```

## Feature already has an approved spec

Ask a [spec reviewer](agents/spec-reviewer.md) to flag gaps when needed. Use [to-issues](skills/to-issues/SKILL.md) to slice the approved behavior into testable outcomes. A separate issue for each technical layer can leave every ticket waiting for integration.

```text
Use to-issues on the approved booking spec. Draft issues for reserving
and cancelling a room. Include a check for each outcome and identify
shared prerequisites. Stop before publishing to GitHub.
```

Once an issue is ready, use [implement-issue](skills/implement-issue/SKILL.md).

## One approved issue

Flow:

implement-issue
→ pr-reviewer when independent review is useful

`implement-issue` already handles implementation, appropriate tests, verification, and delivery preparation.


## Several related issues

Use `issue-flow` when GitHub Issues already exist and need dependency-aware sequencing.

- `issue-flow plan` or “Arma un flow” reviews relevant open issues and proposes execution batches.
- `issue-flow orchestrate Link validation` generates a current, copy-paste-ready prompt for a selected batch.
- Use `to-issues` first when an approved spec still needs to be split into issues.
- Give the generated prompt to a coding agent, or use `batch-orchestrator` when coordinated execution is useful and supported.

Planning and prompt generation do not change issue state or start implementation. This workflow is optional; skip steps that do not add value.


## Bug

Use [debug-with-evidence](skills/debug-with-evidence/SKILL.md) to reproduce the failure, fix its cause and add regression protection. A passing page-load test can miss a broken action.

```text
Use debug-with-evidence. After I open a search result and go back,
the query disappears. Reproduce that sequence, trace where the query
is lost, fix the cause and repeat the same steps to verify the result.
```

Request an [independent review](agents/pr-reviewer.md) if the change warrants one.

## Testing

Use when test quality or missing protection is the problem.

Flow:

test-engineer
→ verify-change

Prioritize meaningful fault detection over test count or arbitrary coverage targets.

Use property-based or mutation testing only when they provide useful signal.


## Application verification

Use `create-verification-skill` when a repository needs repeatable, project-local instructions for exercising its real web, desktop, CLI, or API behavior. It creates a local `verify-<app>` skill and feature map, proves at least one journey when possible, and preserves supporting evidence.

During normal implementation or PR review, `verify-change` uses the project's existing harness or verification skill for affected journeys only. Do not generate a new verification skill for every issue, require full-map coverage on every small PR, or test against production state by default.

## Verification maintenance

Use `maintain-verification-skill` when the project's verification instructions or feature map may have drifted. Source inspection and live exercise cover every mapped feature; fix only verification instructions and report product defects separately. Do not confuse a successful maintenance run with authorization to merge.

## Independent review

Give the [reviewer](agents/pr-reviewer.md) the PR link and the acceptance criteria. A local branch can lag behind the revision under review.

```text
Use review-pr on the linked PR. Confirm the head commit first. Check
whether going back restores the search query and results. Report any
unverified behavior separately from defects. Leave the code unchanged.
```

[review-pr](skills/review-pr/SKILL.md) covers both requirements and engineering quality.

## Git and GitHub delivery

Use when the main task is branch, commit, PR, or merge workflow.

Flow:

github-flow

Project-specific Git rules override reusable defaults.


### Worked examples

These examples use fictional issues and results. Apply project conventions first. For example, a project requiring `AUTH-143` and `change/AUTH-143` keeps that title prefix and branch.

**Small fix.** Issue #141, **Auth: Remove duplicate retry message**. A failed request currently shows two alerts. Acceptance criterion — one failed request shows one alert. The entire plan is to remove the duplicate handler and rerun the alert test. On `fix/141-remove-duplicate-retry-message`, the PR **fix(auth): remove duplicate retry message** says “Closes #141. Removed the second alert handler. The failed-request test passed with one visible alert.”

**Password recovery.** The spec `password-recovery.md` defines **Reject expired reset links**. A token expires at its stated deadline. Use the spec section as the source for these issues.

| Issue | Observable outcome | Blocked by |
| --- | --- | --- |
| #142 Auth: Define the reset token contract | Clients receive an explicit expired result at the deadline | No blockers after review |
| #143 Auth: Reject expired reset links | An expired token cannot change the password | #142 |
| #144 Auth: Offer a replacement link | The user can request a new link from the expired state | #142 |

**Plan — Link validation.** Confirm #142 first. Then assign backend validation (#143), UI recovery (#144) and regression design to three specialists concurrently. Backend owns the token handler, UI owns the replacement action and testing owns boundary cases. The coordinator checks a valid token just before expiry, rejection at and after expiry, and the replacement request from the resulting screen. If two changes touch the same handler, sequence those edits while test design proceeds. With only one worker, report that limit and do the tasks sequentially.

**PR — feat(auth): reject expired reset links.** Branch `feat/143-reject-expired-reset-links`. Closes #143. Related to #144. Boundary unit tests passed. Email delivery remains unverified because the mail sandbox was unavailable.

**Handoff — Finish link validation.** Verify the integrated recovery flow. The token handler on the #143 branch changed after boundary tests passed on `a1b2c3d`. Rerun boundary tests on the current head first, then check the replacement action with #144. Email delivery still needs a working sandbox.

## Continue work elsewhere

Use [handoff](skills/handoff/SKILL.md) to resume in another chat. A passing check on an older commit can mislead the next reviewer.

```text
Use handoff to prepare the next session. Link the branch and PR,
identify the commit that passed the checks and list later edits.
Name the first check the next reviewer should run.
```

## Need new AI configuration

Use:

ai-config-builder build

Flow:

inspect existing configuration
→ CREATE / EXTEND EXISTING / DON'T CREATE
→ create compact configuration
→ treat as experimental
→ test on a real task

Possible artifact types:

- skill;
- agent;
- rule;
- template;
- Project Instruction.


## Workflow improvement

After meaningful real-world usage:

retro

Use evidence from actual work to decide whether something should:

- stay project-specific;
- change in emiStack;
- become automated;
- remain unchanged.

Testing a workflow does not make it accepted or default.


## Durable decision

For a durable decision, record its status, context, rationale, evidence and consequences in the project’s preferred format.

Do not create decision records for trivial choices.


## UI/UX critique, audit, and polish

Use `impeccable` for frontend UI design, critique ("roast"), accessibility/responsiveness audit, or bounded visual polish. Ground decisions in `rules/ui.md` and the product brief before changing styling.

## Stack-specific work (Firebase & Supabase/PostgreSQL)

- **Firebase projects:** load `skills/firebase/SKILL.md` together with `rules/security.md` when working on Auth, Firestore, Security Rules, Emulators, Functions, or Storage.
- **Supabase / PostgreSQL projects:** invoke `agents/supabase-database-reviewer.md` for schema changes, migrations, RLS policies, and SQL function privileges.

## Security audit

Invoke `agents/security-auditor.md` (with `rules/security.md`) before merging or releasing changes that touch authentication, authorization, database/security rules, external integrations, untrusted inputs, or sensitive data flows.

## Technical writing, agent instructions, and docs sync

- Use `unslop` to clean inflated or low-signal technical prose and `humanizer` to restore natural voice while preserving facts (grounded in `rules/writing.md`).
- Use `writing-for-agents` when authoring or trimming `AGENTS.md`, `SKILL.md`, or prompts.
- Invoke `agents/docs-maintainer.md` after meaningful code or workflow changes to synchronize `README.md`, `WORKFLOWS.md`, project documentation, and decision records.

## Learning alongside implementation

Invoke `agents/mentor.md` (opt-in) when understanding the engineering tradeoffs matters alongside completing the task. Do not enable mentor mode automatically when direct implementation is requested.

## Handing a scoped task to a coding agent

Draft a compact, model-agnostic prompt for Codex, Claude Code, or another coding agent, then verify the returned diff and checks independently.

## Workflow Playbooks (End-to-End Recipes)

Playbooks combine skills, agents, rules, and templates into repeatable sequences for common engineering, adversarial debate, deep research, and career jobs (see [#115](https://github.com/ehuerta6/emiStack/issues/115)). Skip steps that add no signal. All **18 interactive runbooks** with copyable kickoff prompts are browsable in the Developer Portal under **Playbooks**.

Use independent first passes for contested decisions. Limit debate to two or three rounds, stop when evidence runs out, and preserve supported dissent. Send accepted findings back to the implementer and verify repairs. For broad research, split reads across three to five scoped researchers when useful, cross-check conflicting evidence and have one writer verify citations. Keep unresolved conflicts visible. Agent consensus cannot grant approval.

The [agent evaluation](https://github.com/ehuerta6/emiStack/issues/111) reserved separate roles for security and documentation. Use PR review for excess complexity, impeccable for UI critique and adversarial skills for debate. Keep reporting with the person or agent doing the work.


### Adversarial & Debate Runbooks

- **Multi-Agent Debate & Decision Council:** `adversarial-discovery` → optional `research-and-compare` → decision record → optional `agents/spec-reviewer.md`. Run 3–5 blind passes with distinct lenses, max 2–3 bounded challenge rounds (anti-sycophancy), preserve minority dissent, hold human gate.
- **Adversarial Product & Architecture Design:** `adversarial-design` → `product-grill`/`grill-me` → selective `adversarial-discovery` + `prototype` → `to-spec` → `agents/spec-reviewer.md`.
- **Idea, Pitch or Spec Roast:** `project-viability` → `product-grill`/`grill-me` → optional `adversarial-discovery`. Extract falsifiable hypotheses, attack from skeptic lenses, conclude `BUILD` / `VALIDATE FIRST` / `DON'T BUILD`.
- **UI/UX Visual Roast & Verified Repair:** `impeccable` (`Critique` + `Audit`) → `verify-change` (real viewport inspection) → `agents/pr-reviewer.md` (`rules/ui.md`).
- **High-Stakes Adversarial Code & Security Panel:** `agents/pr-reviewer.md` + `agents/security-auditor.md` + `agents/supabase-database-reviewer.md` (or `skills/firebase/SKILL.md`) → binding patch → `verify-change` (`rules/security.md`).

### Deep Web Research Runbooks

- **Deep Web Research Fan-Out & Decision Matrix:** `research-and-compare` (1 researcher per option + 1 cross-cutting contrast researcher with controlled overlap) → decision record (cited matrix + flip thresholds).
- **Pro vs. Con Anti-Hype Due Diligence:** `research-and-compare` (bipolar Pro-Evidence vs. Red-Team Contra-Evidence, excluding SEO fluff) → `adversarial-discovery` (1 rebuttal round) → `Adopt / Trial / Reject` verdict.
- **Volatile Info & Freshness Arbitration:** `research-and-compare` (official docs, changelogs, recent analyses) → deterministic freshness/authority arbitration (flag equal-authority ties as `OPEN CONFLICT`).

### Engineering, Audit & Learning Runbooks

- **Idea to Shipped Feature:** `project-viability` → `product-grill`/`grill-me` → optional `prototype` → `to-spec` → `agents/spec-reviewer.md` → `to-issues` → `implement-issue` → `verify-change` → `agents/pr-reviewer.md` → `github-flow`.
- **Single Issue Delivery:** Check open PRs (`rules/github.md`) → `implement-issue` → `verify-change` → `agents/pr-reviewer.md` → `github-flow` (`Closes #<issue>`).
- **Multi-Issue Batch Execution:** `issue-flow` → `agents/batch-orchestrator.md` → `agents/pr-reviewer.md` per PR → `retro`.
- **Bug Investigation & Regression Fix:** reproduction steps and observed behavior → `debug-with-evidence` → `agents/test-engineer.md` → `verify-change` → `agents/pr-reviewer.md` → `github-flow`.
- **Real-App Verification Harness & Maintenance:** `create-verification-skill` / `maintain-verification-skill` → `verify-change`.
- **Project Adoption & AI Config Audit:** `project-audit` → `ai-config-builder` (`ADD / KEEP EXISTING / REPLACE / SKIP`) → `writing-for-agents`.
- **Documentation and Post-PR Review:** `agents/docs-maintainer.md` → `unslop` → `retro` → `python3 scripts/validate_catalog.py`.
- **Session Handoff & Coding-Agent Delegation:** `handoff` (`templates/HANDOFF.md`) → independent `verify-change` on returned claims.
- **Active Learning & Study Loop:** `project-instructions/TRACE.md` or `project-instructions/learning-coach.md` + optional `agents/mentor.md` → `learning-notes`.
- **Resume Roast, Claim-Guard & Interview Prep:** `resume-review` + `project-instructions/resume-reviews.md` → `humanizer`/`unslop` → `project-instructions/interview-prep.md`.

## Automatic Workflow Selection (Signal Routing)

Agents and operators can match an incoming request to a playbook using the primary signal:

| Signal in request | Default Runbook / Entry |
| --- | --- |
| Contested decision / debate between agents | Multi-Agent Debate & Decision Council (`adversarial-discovery`) |
| "Roast this idea/spec/pitch" / viability | Idea, Pitch or Spec Roast (`project-viability` + `grill-me`) |
| Compare 3+ tools/vendors online / deep research | Deep Web Research Fan-Out & Decision Matrix (`research-and-compare`) |
| Evaluate hyped tech / due diligence | Pro vs. Con Anti-Hype Due Diligence (`research-and-compare` + `adversarial-discovery`) |
| Fast-changing APIs, pricing, conflicting docs | Volatile Info & Freshness Arbitration (`research-and-compare`) |
| Single approved `#issue` | Single Issue Delivery (`implement-issue`) |
| Multiple open issues / "Arma un flow" | Multi-Issue Batch Execution (`issue-flow` → `batch-orchestrator`) |
| Failing test, error stack, regression | Bug Investigation & Regression Fix (`debug-with-evidence`) |
| "Roast this UI", layout, a11y, polish | UI/UX Visual Roast & Verified Repair (`impeccable` + `rules/ui.md`) |
| Auth, RLS, Firestore rules, secrets, migrations | High-Stakes Adversarial Code & Security Panel (`security-auditor` / `supabase-database-reviewer` / `firebase`) |
| Stale README, catalog drift, prompt cleanup | Documentation and Post-PR Review (`docs-maintainer` + `unslop`) |
| Study, exam prep, or resume/interview prep | Active Learning Loop (`TRACE`) / Resume Roast (`resume-review`) |

## Core principle

emiStack preserves canonical rules, templates, project instructions, agents, and skills. Prefer shipping relevant operational guidance through self-contained installable skills, without copying entire artifacts or changing their boundaries. `npx skills` does not install Codex agent TOML files, general rules, or Project Instructions.

WORKFLOWS chooses the right tool.

Skills define procedures.

Agents isolate responsibilities.

Rules define stable constraints.

Project Instructions define long-running workspace behavior.

Templates define reusable artifact shapes.

Do not repeat a skill's internal procedure here.

Use the minimum reusable configuration that materially improves the work.
