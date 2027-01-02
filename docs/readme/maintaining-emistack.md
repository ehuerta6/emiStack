# Maintaining emiStack

## Developer Portal

The read-only [Developer Portal](https://ehuerta6.github.io/emiStack/) presents the catalog and workflow guide. Initial deployment requires setting the repository's Pages source to **GitHub Actions** under **Settings → Pages → Build and deployment**.

Run it locally:

```sh
cd portal
npm ci
npm run dev
```

The portal reads canonical Markdown from this repository during its build. From the repository root, run `python3 scripts/validate_catalog.py` to check skill metadata and local Markdown references. From `portal/`, run `npm run build` to create the production site. Both checks run in GitHub Actions for catalog and portal changes.

## Skills-first delivery

emiStack is the canonical vault for AI configuration, but installable skills are the preferred delivery surface for repeatable behavior. When a rule, agent practice, template, or lesson improves an existing skill's workflow, update that skill first. Preserve the canonical artifact and embed only the small, relevant operational subset that lets the skill work after selective `npx skills` installation, even when this repository is unavailable. Project rules and decisions still override generic skill guidance.

Do not copy entire rule files into every skill, turn distinct agents into fake skills, or add a skill only to distribute static rules. Templates, agents, rules, and Project Instructions remain useful in their own right. Keep related instructions consistent when a canonical rule changes. `npx skills update` synchronizes installed skills only.

## Repository layout

- `skills/` — reusable workflows
- `agents/` — specialized roles
- `rules/` — stable engineering constraints
- `templates/` — reusable artifact structures
- `project-instructions/` — reusable multi-chat workspace behavior
- `setup/` — profile installer, curated profiles, and Codex agent TOML generator
- `scripts/` — catalog validator and automatic issue/PR linking
- `AGENTS.md` — instructions for agents working in this repository
- `WORKFLOWS.md` — scenario-based guide and end-to-end workflow playbooks
- `portal/` — read-only developer portal

Useful repository commands:

```sh
python3 scripts/validate_catalog.py
python3 setup/install.py --list-profiles
```

## Principles

- Keep global behavior separate from project-specific context.
- Keep one canonical source for shared instructions.
- Load only the context needed for the current task.
- Prefer the smallest correct implementation.
- Never invent requirements, facts, metrics, test results, or technical decisions.
- Prefer project-specific instructions over reusable defaults.
- Testing something does not automatically make it adopted.
