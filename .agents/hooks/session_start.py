#!/usr/bin/env python3
"""SessionStart hook: inject concise workspace, spec, and workflow context."""

import json
import os
import subprocess
import sys
from pathlib import Path


def get_workspace_root(payload: dict) -> Path:
    cwd = payload.get("cwd")
    if cwd:
        return Path(cwd)
    paths = payload.get("workspacePaths") or []
    if paths:
        return Path(paths[0])
    return Path.cwd().parent


def run_git(root: Path, *args: str) -> str:
    try:
        res = subprocess.run(
            ["git", *args],
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        return res.stdout.strip()
    except Exception:
        return ""


def summarize_specs(root: Path) -> list[str]:
    specs_dir = root / "docs" / "specs"
    if not specs_dir.is_dir():
        return []
    summaries = []
    for path in sorted(specs_dir.glob("*.md")):
        status = "UNKNOWN"
        try:
            for line in path.read_text(encoding="utf-8").splitlines()[:20]:
                if line.lower().startswith("status:"):
                    status = line.split(":", 1)[1].strip()
                    break
        except Exception:
            pass
        summaries.append(f"{path.name} ({status})")
    return summaries


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
    except Exception:
        print("{}")
        return

    root = get_workspace_root(payload)
    branch = run_git(root, "branch", "--show-current") or "(detached/uninitialized)"
    dirty = run_git(root, "status", "--porcelain")
    dirty_count = len(dirty.splitlines()) if dirty else 0
    specs = summarize_specs(root)

    lines = [
        f"[Workspace Context] Branch: {branch} | Uncommitted files: {dirty_count}",
        f"[Specs] {', '.join(specs) if specs else 'None yet — run /spec-plan first.'}",
        "[Workflow Skills] /spec-plan -> /implement-feature -> /verify-spec -> /open-pr | /export-session",
        "[Hard Constraint] React frontend MUST NOT use any UI component library (enforced by PreToolUse hook).",
    ]

    output = {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": "\n".join(lines),
                }
            }
        ]
    }
    print(json.dumps(output))


if __name__ == "__main__":
    main()
