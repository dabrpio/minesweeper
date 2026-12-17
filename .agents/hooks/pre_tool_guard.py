#!/usr/bin/env python3
"""PreToolUse hook: deterministically block forbidden UI libraries and unsafe shell commands."""

import json
import re
import sys

FORBIDDEN_UI_PACKAGES = [
    r"@mui/",
    r"@material-ui/",
    r"\bantd\b",
    r"@ant-design/",
    r"@chakra-ui/",
    r"@mantine/",
    r"\breact-bootstrap\b",
    r"\bsemantic-ui-react\b",
    r"\bprimereact\b",
    r"@nextui-org/",
    r"@heroui/",
    r"@radix-ui/",
    r"@headlessui/",
    r"\bshadcn\b",
    r"\bdaisyui\b",
    r"\bflowbite-react\b",
    r"\bblueprintjs\b",
    r"@blueprintjs/",
    r"\bgrommet\b",
    r"\bevergreen-ui\b",
]

DANGEROUS_COMMAND_PATTERNS = [
    (r"\brm\s+-[^\s]*r[^\s]*f[^\s]*\s+/(\s|$)", "Refusing destructive rm -rf / command."),
    (r"\bgit\s+push\b.*(--force|-f\b)", "Refusing force push (git push --force)."),
    (r"\bgit\s+reset\s+--hard\b", "Refusing destructive git reset --hard."),
    (r"\bDROP\s+DATABASE\b", "Refusing DROP DATABASE command."),
]


def find_forbidden_ui_lib(text: str) -> str | None:
    for pattern in FORBIDDEN_UI_PACKAGES:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return match.group(0)
    return None


def check_run_command(args: dict) -> str | None:
    cmd = str(args.get("CommandLine") or args.get("command") or "")
    for pattern, reason in DANGEROUS_COMMAND_PATTERNS:
        if re.search(pattern, cmd, re.IGNORECASE):
            return reason

    # Block installing forbidden React UI component libraries via npm/yarn/pnpm/bun/npx
    if re.search(r"\b(npm|yarn|pnpm|bun|npx)\b", cmd, re.IGNORECASE):
        if re.search(r"\b(install|add|i|dlx|init)\b", cmd, re.IGNORECASE):
            found = find_forbidden_ui_lib(cmd)
            if found:
                return (
                    f"Blocked by assignment constraint (React without UI component libraries): "
                    f"forbidden UI library '{found}' detected in command."
                )
    return None


def check_file_edit(args: dict) -> str | None:
    path = str(args.get("Path") or args.get("path") or "")
    if not path.endswith("package.json"):
        return None

    chunks = []
    if "Content" in args:
        chunks.append(str(args["Content"]))
    if "Replacement" in args:
        chunks.append(str(args["Replacement"]))
    for edit in args.get("Edits") or []:
        if isinstance(edit, dict) and "Replacement" in edit:
            chunks.append(str(edit["Replacement"]))

    combined = "\n".join(chunks)
    found = find_forbidden_ui_lib(combined)
    if found:
        return (
            f"Blocked by assignment constraint (React without UI component libraries): "
            f"forbidden UI library '{found}' cannot be added to package.json."
        )
    return None


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
    except Exception:
        print(json.dumps({"decision": "allow"}))
        return

    tool_call = payload.get("toolCall") or {}
    tool_name = str(tool_call.get("name") or "")
    args = tool_call.get("args") or {}

    reason = None
    if tool_name == "run_command":
        reason = check_run_command(args)
    elif tool_name in {"edit_file", "write_file"}:
        reason = check_file_edit(args)

    if reason:
        print(json.dumps({"decision": "deny", "reason": reason}))
    else:
        print(json.dumps({"decision": "allow"}))


if __name__ == "__main__":
    main()
