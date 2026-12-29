---
name: ai-config-builder
description: Bootstrap a repository, adopt existing AI configuration, or design skills, agents, rules, templates and project instructions.
---

# AI config builder

Use this skill when creating or changing reusable AI configuration.

## Modes

Choose the mode that matches the project's current state.

### Bootstrap

Use for a minimal starting plan. If the repository already has meaningful code or configuration, continue with Adopt and keep the same checks and report. For unresolved product questions use `product-grill` if available, or `grill-me` for joint product and technical decisions. Defer stack choices until supported by evidence.

### Adopt

Use when the project is defined or already exists. Preserve local instructions and conventions. Compare reusable configuration against what the project already does.

### Bootstrap and Adopt checks

1. **Inspect before selecting.** Identify the client, next task, applicable instructions and linked decisions. Check manifests, scripts and CI for the actual stack and verification commands. Inventory existing project and global skills, rules, agents and workflow routes that affect this task. Record unknowns. An empty repo can still inherit user configuration.
2. **Select the minimum.** Check available workflow guidance and skill descriptions. Reuse suitable global skills across projects. Keep shared team requirements, project commands and exceptions local. Skip extra roles unless isolation helps. If the catalog is unavailable, work from installed resources and flag any unverified recommendations.
3. **Map each selected item to its loader.** For a workflow, identify its entry prompt and available steps. For a rule, put the essential constraint or an explicit read instruction with a reachable path in instructions the client loads. Check actual instruction precedence. For an agent, verify a native definition such as a Codex TOML in `.codex/agents/` or Claude Code Markdown with front matter in `.claude/agents/`. If only a role document is available, provide its path for manual use and disclose any missing independent review.
4. **Preview changes.** From an emiStack checkout, `python3 setup/install.py --list-profiles` lists skill bundles. Preview only relevant operations with `--dry-run` and `--profile NAME --agent CLIENT --scope project`, `--init-project TARGET` or `--generate-codex-agents TEMP_DIR`. Run project-scoped installs from the intended target using the installer's absolute path. Initialization includes GitHub templates. Generate wrappers in an empty staging directory and select only needed roles. Their absolute paths require the checkout to stay accessible. Skip the installer when unavailable or broader than the plan.
5. **Preserve and verify.** Present the plan before edits. Apply only authorized changes, require explicit approval for replacements and preserve unrelated content. Resolve references from the consuming project, including wrapper targets. Check discovery using the client's inventory when available. To verify loading, use a fresh session to recall a specific rule or exercise the selected role or skill on a harmless task. Distinguish files found, resources listed and behavior observed. Report unavailable checks and any missing prerequisites.

### Build

Use when creating or extending a skill, agent, rule, template, or Project Instruction.

Inspect:

- `README.md`;
- related existing configuration;
- the target project's context.

Then choose:

- CREATE
- EXTEND EXISTING
- DON'T CREATE

Do not create a new artifact when an existing one already owns the responsibility.

### Create a ChatGPT or Claude Project

Use when setting up a long-running workspace with multiple related chats. This is a Project Instruction task, not a request to copy a whole preset unchanged.

1. Select the closest existing preset from `README.md` and `WORKFLOWS.md`; use `project-base` only when no specialized preset fits.
2. Identify the project's purpose, scope, audience, and sources of truth from supplied files and explicit decisions. Record missing context rather than filling gaps.
3. Separate durable workspace behavior from reference documents. Keep instructions focused on how chats should work; keep detailed facts, research, and evolving project material in referenced files.
4. Preserve decisions and rationale in a durable project source so they carry across chats. Distinguish decisions from findings, hypotheses, and open questions.
5. Remove generic preset instructions that do not apply. Avoid repeating context already present in project files or another authoritative instruction.
6. Add only project-specific customization needed to resolve actual requirements or constraints. Keep project-specific behavior authoritative over reusable defaults.
7. Return concise final Project Instructions, the chosen preset, the sources used, and any unresolved questions.
8. Keep the complete, paste-ready Project Instructions at **8,000 characters or fewer** as an emiStack portability constraint, or below a smaller limit stated by the target platform. Count exactly the text for the Project Instructions field, including headings, Markdown, whitespace, and line breaks; exclude separate commentary or source links that will not be pasted. If it exceeds the limit, remove redundant or generic guidance and reference material first while preserving project-specific authority, source precedence, important constraints, and confirmed decisions. Check the final count before delivery, and report a verified count only if you actually counted it. Apply this to the available presets in `project-instructions/`.

For a worked compression example, see [Project Instructions character cap](references/project-instructions-cap-example.md).

## Identify the artifact type

Choose:

- Skill — procedure for a specific task.
- Agent — specialized role or isolated responsibility.
- Rule — stable constraint.
- Template — reusable artifact structure.
- Project Instruction — long-lived behavior for a multi-chat project.

## Skills-first distribution

emiStack remains the canonical vault for reusable skills, agents, rules, templates, and project instructions. Prefer updating a **relevant installable skill** when knowledge from another artifact should change how agents perform a task.

- Keep canonical rules, templates, and agents in their own files; do not delete or reclassify them for CLI convenience.
- Embed only the essential, task-relevant constraints, precedence, safety boundaries, and completion criteria into the corresponding skill so a globally installed copy can operate without a checkout of this repository.
- Treat a skill as standalone: test the instruction path when sibling skills, rules, agents, or templates are inaccessible; provide a fallback or state the dependency honestly.
- Preserve project-specific context in its own repository. Do not transfer secrets, credentials, or domain decisions into global skills.
- Prefer extending an existing skill to creating another skill with an overlapping trigger. Create a new skill only for a distinct repeatable workflow.
- Avoid copying complete rules or templates into every skill. The canonical file stays authoritative for maintenance, while a concise operational subset travels with the skill. Keep those subsets consistent when the canonical behavior changes.
- Agents remain isolated roles, not disguised skills; project instructions and templates retain their own purposes. `npx skills` distributes skills, not these other artifact types.

This is a packaging priority, not a requirement to expand the catalog or rewrite every artifact.

## Discovery

Ask only the questions needed to define:

- purpose;
- trigger or use case;
- required context;
- expected behavior;
- boundaries;
- output;
- completion criteria;
- tools or related skills;
- how it will be tested.

For agents also determine:

- what responsibility is isolated;
- what the agent may modify;
- what requires approval;
- when it must stop;
- what it reports back.

## Writing

Keep configuration compact.

Prefer:
- clear responsibilities;
- behavior over explanation;
- references to canonical sources;
- progressive disclosure.

Avoid:
- duplicated rules;
- giant instruction files;
- speculative capabilities;
- implementation details that belong in project code;
- copying documentation into prompts.

Use `writing-for-agents` when useful.

## Adoption

Default new configuration to experimental until usage supports promotion, **unless the user explicitly directs immediate adoption**. Record explicit acceptance separately from execution or test evidence: adoption does not prove the configuration works. Do not infer acceptance from catalog presence.

## Return

Match the output to the selected mode.

### Bootstrap and Adopt

For each relevant skill, rule, agent or workflow, report the action, reason, local or global scope, loading path and evidence. Use ADD, KEEP EXISTING (reuse), REPLACE (approval required) or SKIP. Describe adaptations as additions that preserve existing behavior or as proposed replacements when behavior changes.

List omissions, deferred decisions, verification limits and the next useful check or discovery step. Mark new configuration as testing.

### Build

Provide:

- CREATE / EXTEND EXISTING / DON'T CREATE;
- artifact type and name;
- overlap with existing configuration;
- proposed file location;
- finished content when creation is approved;
- one realistic test scenario.
