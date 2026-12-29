# Setup & Distribution CLI

This directory provides lightweight, zero-dependency Python tooling for installing curated skill profiles, generating Codex agent TOML wrappers, and bootstrapping minimal templates into new projects.

## List curated profiles

```sh
python3 setup/install.py --list-profiles
```

## Install a skill profile

Preview the exact `npx skills add` command first with `--dry-run`:

```sh
python3 setup/install.py --profile core --agent codex --dry-run
python3 setup/install.py --profile fullstack --agent claude-code
```

To try a single skill without installing it permanently (supported by `vercel-labs/skills`):

```sh
npx skills use ehuerta6/emiStack@grill-me --agent claude-code
```

## Generate Codex TOML agent definitions

Codex loads custom subagents from `~/.codex/agents/*.toml` or `.codex/agents/*.toml`. Generate wrappers pointing to this local checkout:

```sh
python3 setup/install.py --generate-codex-agents ~/.codex/agents --dry-run
```

## Bootstrap a project safely

Copy starter GitHub Issue/PR templates and a minimal `AGENTS.md` without overwriting existing files:

```sh
python3 setup/install.py --init-project /path/to/your-repo --dry-run
```

## Check discovery and invocation

Every catalog skill declares a directory-matching `name` and a one-line `description` in the YAML front matter of `SKILL.md`. Include the task in that description so the client can match a request to an installed skill.

| Request | Codex | Claude Code |
| --- | --- | --- |
| “Reproduce the regression and isolate its cause.” | Can select `debug-with-evidence` from its description. | Can select the same skill when model invocation is enabled. |
| “Walk me through the completed change.” | Invoke `$teaching` explicitly. Its `agents/openai.yaml` sets `policy.allow_implicit_invocation` to `false`. | Invoke `/teaching` explicitly. Its front matter sets `disable-model-invocation` to `true`. |

Teaching starts only on request so an explanation does not unexpectedly turn into a lesson. Other catalog skills leave these settings at client defaults. Verify that installation preserved any sidecar file and check the client's skill list. Discovery alone cannot predict which skill a model will choose. See the [Codex](https://developers.openai.com/codex/skills/) and [Claude Code](https://code.claude.com/docs/en/skills) skill references.

Each Markdown agent has an H1 display name and a one-line opening description. The generator above uses the filename stem as the Codex `name`, the opening line as `description`, and the checkout path in `developer_instructions`. Keep that checkout accessible. Other clients need their own adaptation. For example, [Claude Code subagents](https://code.claude.com/docs/en/sub-agents) use Markdown with YAML `name` and `description` above the instructions. Installing skills does not register these agents.

Run `python3 scripts/validate_catalog.py` from the checkout to check this catalog's conventions, including both teaching policies. The validator checks the single-line forms used here and two-space indentation under `policy`. Use `python3 -m unittest discover -s scripts` to test rejection cases.
