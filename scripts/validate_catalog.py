#!/usr/bin/env python3
"""Consistency checks for the emiStack catalog."""

from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PROJECT_INSTRUCTIONS_MAX_CHARS = 8000


def fail(errors: list[str], message: str) -> None:
    errors.append(message)


def check_local_markdown_links(
    doc: Path, content: str, errors: list[str], root: Path
) -> None:
    """Catch broken relative Markdown links while ignoring fenced code examples."""
    content = re.sub(
        r"(?ms)^ {0,3}(`{3,}|~{3,})[^\n]*\n.*?^ {0,3}\1[ \t]*$",
        "",
        content,
    )
    content = re.sub(r"(?<!`)`+[^`\n]*`+(?!`)", "", content)
    doc = doc.resolve()
    patterns = (
        re.compile(r"!?\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))"),
        re.compile(r"(?m)^ {0,3}\[[^\]]+\]:\s*(?:<([^>]+)>|([^\s]+))"),
    )
    root = root.resolve()
    for pattern in patterns:
        for match in pattern.finditer(content):
            destination = match.group(1) or match.group(2)
            parsed = urlsplit(destination)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            target_name = unquote(parsed.path)
            if Path(target_name).suffix.lower() not in {".md", ".markdown"}:
                continue
            target = (doc.parent / target_name).resolve()
            if not target.is_relative_to(root):
                fail(
                    errors,
                    f"{doc.relative_to(root)} links outside the repository: '{destination}'",
                )
            elif not target.is_file():
                fail(errors, f"{doc.relative_to(root)} links to missing Markdown file '{destination}'")


def field(metadata: str, key: str) -> str:
    """Read the catalog's single-line fields without consuming the next key."""
    values = re.findall(rf"^{key}:[ \t]*(.*)$", metadata, re.M)
    if len(values) != 1:
        return ""
    value = values[0].strip()
    if value.startswith(("'", '"')):
        return value[1:-1].strip() if value.endswith(value[0]) else ""
    value = value.split(" #", 1)[0].rstrip()
    if value.lower() in {"null", "true", "false"} or value.startswith(("#", "[", "{", "|", ">")):
        return ""
    return value


def check_teaching_policy(path: Path, metadata: str, errors: list[str]) -> None:
    if re.findall(r"^disable-model-invocation:[ \t]*(.*)$", metadata, re.M) != ["true"]:
        fail(errors, "teaching requires disable-model-invocation: true for Claude Code")
    config = path.parent / "agents/openai.yaml"
    text = config.read_text(encoding="utf-8") if config.is_file() else ""
    sections = re.findall(r"^policy:[ \t]*\n((?: +[^\n]*\n)*)", text + "\n", re.M)
    policy = sections[0] if len(sections) == 1 else ""
    if re.findall(r"^  allow_implicit_invocation:[ \t]*(.*)$", policy, re.M) != ["false"]:
        fail(errors, "teaching requires policy.allow_implicit_invocation: false for Codex")


def main() -> int:
    errors: list[str] = []
    catalog_docs = [ROOT / "README.md", *sorted((ROOT / "docs" / "readme").glob("*.md"))]
    catalog_text = "\n".join(path.read_text(encoding="utf-8") for path in catalog_docs)

    # 1. Validate skills front matter and naming.
    skills = sorted((ROOT / "skills").glob("*/SKILL.md"))
    for path in skills:
        rel = str(path.relative_to(ROOT))
        content = path.read_text(encoding="utf-8")
        if not content.startswith("---\n"):
            fail(errors, f"{rel} has no YAML front matter")
            continue
        parts = content.split("---\n", 2)
        if len(parts) < 3:
            fail(errors, f"{rel} has unclosed front matter")
            continue
        metadata = parts[1]
        skill_name = field(metadata, "name")
        description = field(metadata, "description")
        expected = path.parent.name
        if not skill_name:
            fail(errors, f"{rel} is missing a valid name field")
        elif len(skill_name) > 64 or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", skill_name):
            fail(errors, f"{rel} name does not meet Agent Skills naming requirements")
        elif skill_name != expected:
            fail(errors, f"{rel} name '{skill_name}' does not match directory '{expected}'")
        if not description or not any(c.isalpha() for c in description):
            fail(errors, f"{rel} is missing a valid description field")
        elif len(description) > 1024:
            fail(errors, f"{rel} description exceeds 1024 characters")
        if expected == "teaching":
            check_teaching_policy(path, metadata, errors)
        if re.search(r"^metadata:\s*(?:#.*)?$", metadata, re.M):
            fail(errors, f"{rel} has empty metadata; omit it or provide string key-value fields")
        if rel not in catalog_text:
            fail(errors, f"Orphan skill not listed in README catalog: '{rel}'")

    # 2. Validate agents structure and catalog presence.
    agents = sorted((ROOT / "agents").glob("*.md"))
    for path in agents:
        rel = str(path.relative_to(ROOT))
        text = path.read_text(encoding="utf-8")
        if not re.match(r"^# [^\n]*\w", text):
            fail(errors, f"{rel} must start with an H1 heading")
        introduction = text.partition("\n")[2].lstrip()
        if not introduction or introduction.startswith(("#", "<", "```", "|")):
            fail(errors, f"{rel} needs an opening description before its sections")
        if not re.search(r"^##\s+(?:Boundaries|Rules|Recovery and gates)\b", text, re.M):
            fail(errors, f"{rel} is missing a Boundaries/Rules section")
        if rel not in catalog_text:
            fail(errors, f"Orphan agent not listed in README catalog: '{rel}'")

    # 3. Validate rules, templates, and Project Instructions catalog presence & char cap.
    rules = sorted((ROOT / "rules").glob("*.md"))
    for path in rules:
        rel = str(path.relative_to(ROOT))
        if rel not in catalog_text:
            fail(errors, f"Orphan rule not listed in README catalog: '{rel}'")

    templates = sorted((ROOT / "templates").glob("*.md"))
    for path in templates:
        rel = str(path.relative_to(ROOT))
        if rel not in catalog_text:
            fail(errors, f"Orphan template not listed in README catalog: '{rel}'")

    project_instructions = sorted((ROOT / "project-instructions").glob("*.md"))
    for path in project_instructions:
        rel = str(path.relative_to(ROOT))
        text = path.read_text(encoding="utf-8")
        if len(text) > PROJECT_INSTRUCTIONS_MAX_CHARS:
            fail(
                errors,
                f"{rel} exceeds {PROJECT_INSTRUCTIONS_MAX_CHARS} characters ({len(text)} chars)",
            )
        if rel not in catalog_text:
            fail(errors, f"Orphan Project Instruction not listed in README catalog: '{rel}'")

    # 4. Verify GitHub PR template stays synchronized with templates/PULL_REQUEST.md.
    pr_template = ROOT / "templates" / "PULL_REQUEST.md"
    gh_pr_template = ROOT / ".github" / "PULL_REQUEST_TEMPLATE.md"
    if pr_template.is_file() and gh_pr_template.is_file():
        if pr_template.read_text(encoding="utf-8") != gh_pr_template.read_text(encoding="utf-8"):
            fail(
                errors,
                ".github/PULL_REQUEST_TEMPLATE.md drifted from templates/PULL_REQUEST.md",
            )

    # 5. Catch broken local Markdown links and missing repo-relative file paths.
    docs = sorted(
        path
        for path in ROOT.rglob("*.md")
        if not {".git", "node_modules", "dist"}.intersection(path.parts)
    )
    path_pattern = re.compile(
        r"(?<![\w./-])((?:skills|agents|rules|templates|project-instructions|scripts|setup)/[\w./-]+\.(?:md|py|json))(?![\w.-])"
    )
    for doc in docs:
        text = doc.read_text(encoding="utf-8")
        check_local_markdown_links(doc, text, errors, ROOT)
        for ref in path_pattern.findall(text):
            if not (ROOT / ref).is_file():
                fail(errors, f"{doc.relative_to(ROOT)} references missing file '{ref}'")

    if errors:
        print("Catalog validation failed:")
        for error in errors:
            print(f"- {error}")
        return 1
    print(
        f"Catalog validation passed ({len(skills)} skills, {len(agents)} agents, "
        f"{len(rules)} rules, {len(templates)} templates, {len(project_instructions)} Project Instructions)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
