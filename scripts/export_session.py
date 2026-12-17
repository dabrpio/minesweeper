#!/usr/bin/env python3
"""Export an Antigravity transcript.jsonl file to clean, secret-redacted Markdown."""

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

SECRET_PATTERNS = [
    (re.compile(r"(?i)(bearer\s+)[A-Za-z0-9._\-]{16,}"), r"\1[REDACTED]"),
    (re.compile(r"(?i)(api[_-]?key|token|secret|password)\s*[:=]\s*['\"]?[A-Za-z0-9._\-/+=]{8,}['\"]?"), r"\1=[REDACTED]"),
    (re.compile(r"gh[pousr]_[A-Za-z0-9_]{20,}"), "[REDACTED_GITHUB_TOKEN]"),
    (re.compile(r"-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----"), "[REDACTED_PRIVATE_KEY]"),
]


def redact(text: str) -> str:
    for pattern, repl in SECRET_PATTERNS:
        text = pattern.sub(repl, text)
    return text


def extract_text(value) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, list):
        parts = [extract_text(item) for item in value]
        return "\n".join(p for p in parts if p)
    if isinstance(value, dict):
        for key in ("text", "content", "message", "userMessage", "response", "output"):
            if key in value and value[key]:
                return extract_text(value[key])
    return ""


def parse_entries(input_path: Path) -> list[dict]:
    entries = []
    for idx, line in enumerate(input_path.read_text(encoding="utf-8").splitlines(), start=1):
        line = line.strip()
        if not line:
            continue
        try:
            obj = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(obj, dict):
            obj["_line"] = idx
            entries.append(obj)
    return entries


def clean_user_prompt(text: str) -> str:
    # Unwrap <USER_REQUEST> blocks and strip bulky <ADDITIONAL_METADATA> / <SYSTEM_MESSAGE> wrappers
    requests = re.findall(r"<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>", text)
    if requests:
        return "\n\n".join(r.strip() for r in requests if r.strip())
    text = re.sub(r"<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>", "", text)
    text = re.sub(r"<SYSTEM_MESSAGE>[\s\S]*?</SYSTEM_MESSAGE>", "", text)
    return text.strip()


def format_entry(obj: dict) -> str | None:
    role = str(obj.get("role") or obj.get("type") or obj.get("stepType") or "").lower()
    timestamp = obj.get("timestamp") or obj.get("createdAt") or ""
    ts_suffix = f" ({timestamp})" if timestamp else ""

    # Tool call summaries (keep concise for recruiter readability)
    tool_name = obj.get("toolName") or obj.get("tool") or (obj.get("toolCall") or {}).get("name")
    if tool_name or "tool" in role:
        name = tool_name or role
        summary = obj.get("toolSummary") or (obj.get("args") or {}).get("toolSummary") or ""
        detail = f": {summary}" if summary else ""
        return f"- **Tool `{name}`**{detail}"

    # User messages
    if "user" in role:
        text = clean_user_prompt(extract_text(obj.get("content") or obj.get("message") or obj.get("userInput") or obj))
        if not text:
            return None
        return f"\n### User{ts_suffix}\n\n{redact(text)}\n"

    # Assistant / model messages
    if any(k in role for k in ("assistant", "model", "planner", "response")):
        text = extract_text(obj.get("content") or obj.get("response") or obj.get("message") or obj)
        if not text:
            return None
        return f"\n### Assistant{ts_suffix}\n\n{redact(text)}\n"

    return None


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Convert an Antigravity transcript.jsonl into clean, secret-redacted Markdown."
    )
    parser.add_argument("--input", required=True, help="Path to transcript.jsonl")
    parser.add_argument("--output", required=True, help="Destination Markdown file path")
    parser.add_argument("--title", default="AI Agent Session Export", help="Markdown document title")
    args = parser.parse_args()

    input_path = Path(args.input).expanduser()
    output_path = Path(args.output)

    if not input_path.is_file():
        print(f"Error: input transcript not found: {input_path}", file=sys.stderr)
        sys.exit(1)

    entries = parse_entries(input_path)
    blocks = []
    for entry in entries:
        rendered = format_entry(entry)
        if rendered:
            blocks.append(rendered)

    exported_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    header = [
        f"# {args.title}",
        "",
        f"- **Exported at**: {exported_at}",
        f"- **Source entries parsed**: {len(entries)}",
        "- **Sanitization**: Automated secret/token redaction applied",
        "",
        "---",
        "",
    ]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(header + blocks) + "\n", encoding="utf-8")
    print(f"Exported {len(blocks)} blocks from {len(entries)} entries -> {output_path}")


if __name__ == "__main__":
    main()
