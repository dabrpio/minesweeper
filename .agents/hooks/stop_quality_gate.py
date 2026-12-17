#!/usr/bin/env python3
"""Stop hook: run fast verification gate when backend/ or frontend/ has uncommitted changes."""

import json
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


def has_app_code_changes(root: Path) -> bool:
    try:
        res = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if res.returncode != 0:
            return False
        for line in res.stdout.splitlines():
            if len(line) < 4:
                continue
            path = line[3:].strip().split(" -> ")[-1]
            if path.startswith("backend/") or path.startswith("frontend/"):
                return True
        return False
    except Exception:
        return False


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
    except Exception:
        print(json.dumps({"decision": "allow"}))
        return

    # Only gate normal turn completions, and never loop if we already forced continuation.
    if payload.get("terminationReason") != "NO_TOOL_CALL":
        print(json.dumps({"decision": "allow"}))
        return
    if payload.get("continuationActive"):
        print(json.dumps({"decision": "allow"}))
        return

    root = get_workspace_root(payload)
    if not has_app_code_changes(root):
        print(json.dumps({"decision": "allow"}))
        return

    verify_script = root / "scripts" / "verify.sh"
    if not verify_script.is_file():
        print(json.dumps({"decision": "allow"}))
        return

    try:
        res = subprocess.run(
            ["bash", str(verify_script), "--fast"],
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=25,
            check=False,
        )
    except subprocess.TimeoutExpired:
        print(
            json.dumps(
                {
                    "decision": "continue",
                    "reason": "Quality gate timed out running scripts/verify.sh --fast. Investigate slow tests or hangs before finishing.",
                }
            )
        )
        return
    except Exception:
        print(json.dumps({"decision": "allow"}))
        return

    if res.returncode != 0:
        combined = (res.stdout + "\n" + res.stderr).strip()
        tail = "\n".join(combined.splitlines()[-25:])
        print(
            json.dumps(
                {
                    "decision": "continue",
                    "reason": (
                        "Quality gate failed (scripts/verify.sh --fast). "
                        "Fix all reported issues before finishing:\n\n" + tail
                    ),
                }
            )
        )
        return

    print(json.dumps({"decision": "allow"}))


if __name__ == "__main__":
    main()
