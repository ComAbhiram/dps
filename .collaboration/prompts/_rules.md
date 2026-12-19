## Context rules (keep token use low)
- The task below already contains the standards and file paths you need. Do not open files under D:\Claude-Engineering, docs/PROJECT_STATUS.md, docs/IMPLEMENTATION_PLAN.md or .collaboration/TASK_BOARD.md.
- Never print a whole HTML, CSS or Markdown file. Find lines with `rg -n "<pattern>" <file>`, then read at most 120 lines around them.
- Do not search plugin or WordPress core folders broadly; name the exact file.
- Keep command output short (pipe through `Select-Object -First 60` or `head -60`). Do not re-read a file you have already read.
- Run `php -l` / `node --check` on files you change. Finish with a short list of changed files and anything left undone.

