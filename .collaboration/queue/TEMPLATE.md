Id: <task-id, same as the file name>
Approved: yes
Depends: none
Files: <comma-separated paths this task may change; a path ending in / allows that folder>

## Objective
<one paragraph: what to build and why>

## Standards
<only the rules that apply, summarised from the verified standards; name a standard file only if it must be read in full>

## Context
<exact source files and line ranges to read; existing helpers to reuse>

## Acceptance
<checklist the result must meet>

## Testing
<commands to run: php -l, node --check, curl checks>

## Restrictions
<never: files outside Files, merge, push, deploy, destructive operations, business decisions, credentials, central standards>

## Deliverables
<changed files, short note of anything left undone>
