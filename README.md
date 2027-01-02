<h1 align="center"><img src="portal/public/logo-lockup.svg" alt="emiStack" width="320" /></h1>

<p align="center">Reusable skills, agents, rules, templates, and workflows for AI-assisted engineering.</p>

<p align="center">
  <a href="https://github.com/ehuerta6/emiStack/actions/workflows/deploy-portal.yml"><img src="https://github.com/ehuerta6/emiStack/actions/workflows/deploy-portal.yml/badge.svg?branch=main" alt="Developer Portal workflow" /></a>
  <a href="https://ehuerta6.github.io/emiStack/"><img src="https://img.shields.io/badge/portal-GitHub%20Pages-c9d6df?logo=github&logoColor=0f1115" alt="Open the Developer Portal" /></a>
</p>

emiStack is a personal configuration repository. Start with a concrete task, follow the project's instructions, and install only the reusable pieces you need.

## Quick start

For example, install the PR review skill for Codex:

```sh
npx skills add ehuerta6/emiStack -g -a codex -s review-pr
```

The skills CLI installs skills only. Agents, rules, templates, and Project Instructions have separate setup steps. See the [setup guide](setup/README.md).

## Documentation

- [Choose the right artifact](docs/readme/choosing-configuration.md)
- [Browse the catalog](docs/readme/catalog.md)
- [Configure Codex and Claude Code](docs/readme/client-setup.md)
- [Maintain emiStack](docs/readme/maintaining-emistack.md)
- [Workflow guide](WORKFLOWS.md)
- [Developer Portal](https://ehuerta6.github.io/emiStack/)

Catalog sections:

[Skills](docs/readme/skills.md) · [Agents](docs/readme/agents.md) · [Rules](docs/readme/rules.md) · [Templates](docs/readme/templates.md) · [Project Instructions](docs/readme/project-instructions.md)
