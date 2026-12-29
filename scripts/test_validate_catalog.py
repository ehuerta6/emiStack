"""Regression checks for the catalog's single-line metadata conventions."""

from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

import validate_catalog


class MetadataTest(TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.agent = self.root / "agents/reviewer.md"
        self.agent.parent.mkdir()
        self.agent.write_text("# Reviewer\n\nReview changes.\n\n## Rules\n")
        self.skill = self.root / "skills/example/SKILL.md"
        self.skill.parent.mkdir(parents=True)
        self.skill.write_text("---\nname: example\ndescription: Review changes.\n---\n")
        (self.root / "README.md").write_text("agents/reviewer.md skills/example/SKILL.md")

    def validate(self, expected_error=None):
        output = StringIO()
        with patch.object(validate_catalog, "ROOT", self.root), redirect_stdout(output):
            status = validate_catalog.main()
        self.assertEqual(status, int(bool(expected_error)), output.getvalue())
        if expected_error:
            self.assertIn(expected_error, output.getvalue())

    def test_no_optional_fields(self):
        self.validate()

    def test_description_cannot_consume_another_field(self):
        for value in ["", "''", "# comment", "null", "[]", "true", "text\ndescription: duplicate"]:
            with self.subTest(value=value):
                self.skill.write_text(f"---\nname: example\ndescription: {value}\nlicense: MIT\n---\n")
                self.validate("description")

    def test_agent_needs_title_and_opening_description(self):
        self.agent.write_text("#  \n\nReview changes.\n\n## Rules\n")
        self.validate("heading")
        self.agent.write_text("# Reviewer\n\n## Rules\nCheck tests.\n")
        self.validate("description")

    def test_teaching_requires_both_client_policies(self):
        self.skill.parent.rename(self.root / "skills/teaching")
        self.skill = self.root / "skills/teaching/SKILL.md"
        (self.root / "README.md").write_text("agents/reviewer.md skills/teaching/SKILL.md")
        self.skill.write_text("---\nname: teaching\ndescription: Teach.\n---\n")
        self.validate("disable-model-invocation")
        self.skill.write_text("---\nname: teaching\ndescription: Teach.\ndisable-model-invocation: true\n---\n")
        self.validate("allow_implicit_invocation")
        policy = self.skill.parent / "agents/openai.yaml"
        policy.parent.mkdir()
        policy.write_text("interface:\n  allow_implicit_invocation: false\n")
        self.validate("allow_implicit_invocation")
        policy.write_text("policy:\n  allow_implicit_invocation: false\n")
        self.validate()
