# Agents

Specialized roles in [`agents/`](../../agents/) can help when isolating responsibility or context improves the work. They are role definitions, not skills that the skills CLI installs.

- [pr-reviewer](../../agents/pr-reviewer.md) — independently review completed implementation work.
- [mentor](../../agents/mentor.md) — explain engineering concepts and decisions during a task.
- [supabase-database-reviewer](../../agents/supabase-database-reviewer.md) — review Supabase and PostgreSQL schema, migrations, RLS, and database security.
- [batch-orchestrator](../../agents/batch-orchestrator.md) — execute an approved multi-issue plan with review and merge gates.
- [spec-reviewer](../../agents/spec-reviewer.md) — independently review a specification before implementation.
- [test-engineer](../../agents/test-engineer.md) — design tests around behavior, regressions, and invariants.
- [security-auditor](../../agents/security-auditor.md) — review trust boundaries, authorization, secrets, and untrusted input.
- [docs-maintainer](../../agents/docs-maintainer.md) — align documentation with verified changes without editing application logic.

Codex custom agents require TOML definitions; see [client setup](client-setup.md#codex-agents). Start with one role that addresses a concrete need rather than converting every agent.
