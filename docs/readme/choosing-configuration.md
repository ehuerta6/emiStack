# Choose a configuration artifact

Choose the smallest artifact that fits the task.

```mermaid
flowchart LR
  project["Project-specific decisions"] -->|take precedence over| reusable
  guides["Catalog and workflow guide"] -->|help choose| reusable
  reusable["Reusable configuration<br/><br/>Skills · repeatable workflows<br/>Agents · focused roles<br/>Rules · stable guidance<br/>Templates · artifact starting points<br/>Project Instructions · workspace context"]
```

| Artifact | Use it for |
| --- | --- |
| [Skill](skills.md) | A repeatable workflow, such as [research-and-compare](../../skills/research-and-compare/SKILL.md). |
| [Agent](agents.md) | A focused role that benefits from its own instructions or review context. |
| [Rule](rules.md) | A stable constraint for many kinds of work, such as [security](../../rules/security.md). |
| [Template](templates.md) | A starting structure for a new issue, plan, handoff, or pull request. |
| [Project Instruction](project-instructions.md) | Shared context for a long-running workspace, such as [research-workspace](../../project-instructions/research-workspace.md). |

You do not need to adopt the whole catalog. In an existing repository, inspect its instructions first and keep product and architecture decisions there. Add project-scoped configuration only when it solves a concrete need.

For nontechnical work, see [research-and-compare](../../skills/research-and-compare/SKILL.md), [learning-coach](../../project-instructions/learning-coach.md), or [project-base](../../project-instructions/project-base.md). For a focused study cycle across technical and nontechnical subjects, see [TRACE](../../project-instructions/TRACE.md); [learning-coach](../../project-instructions/learning-coach.md) remains the roadmap-driven preset for technical learning.
