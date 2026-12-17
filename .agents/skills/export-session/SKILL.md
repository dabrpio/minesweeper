---
name: export-session
description: >-
  Use this skill to export Antigravity agent conversation transcripts
  (transcript.jsonl) into clean, secret-redacted Markdown files under
  docs/sessions/ and update docs/TIME_LOG.md for recruitment submission.
---

# Export-Session Skill (Session Archival & Time Log)

The assignment requires committing all AI agent session exports and working files to the repository.

## Steps

1. **Locate Conversation Transcript**
   - Antigravity stores transcripts at:
     `~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`
   - Identify the active (or specified) conversation ID.

2. **Run Exporter Script**
   - Execute:
     ```bash
     python3 scripts/export_session.py \
       --input ~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl \
       --output docs/sessions/<YYYY-MM-DD>-<phase-slug>.md \
       --title "<Session Title>"
     ```
   - The script automatically redacts common secret patterns (API keys, Bearer tokens, passwords, private keys) and formats user prompts, assistant replies, and tool call summaries cleanly.

3. **Update Time Log**
   - Record the session duration and completed milestone in `docs/TIME_LOG.md` (and keep total time synced with `README.md` before final submission).

4. **Verify & Commit**
   - Inspect the generated Markdown file to confirm no secrets or sensitive paths leaked.
   - Commit with `docs(sessions): export <phase-slug> agent session`.
