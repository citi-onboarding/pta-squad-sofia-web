## Why

Every task goes through the same two moments where people get stuck: before
coding, turning the task card into a clear plan, and before review, being able to
explain what changed and why. The team is expected to write two or three lines
about the task before coding, and reviewers must describe a change in their own
words and point out one risk. Today all of this is done by hand, task by task.

## What Changes

- Add the `citi-task-study` agent skill under `.agents/skills/`. It only reads
  files and Git history; it never edits anything.
- **Before coding** (no changes on the branch yet): it explains the task, lists
  the rules it depends on, drafts the two or three lines for the task record, and
  maps each acceptance item to the test that will prove it.
- **After coding** (the branch has changes): it explains the flow of the change,
  the decisions and the risks, pointing to files and lines, then asks questions
  one at a time and comments on each answer. For a reviewer, it ends by asking
  for the summary and the risk the review rule requires.
- List the skill in `AGENTS.md` §Agent skills and in the `citi-playbook` routing
  table.

### Out of scope

- Writing or fixing code, running tests, or reviewing against the rules. Those
  are `citi-tdd-cycle`, `citi-verify-scope`, and `citi-review-change`.

## Capabilities

### New Capabilities

None. This is tooling and changes no observable API behavior, so the change
declares `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- **API, database, security:** none. The skill has read-only tools.
- **Developers:** a new `/citi-task-study` command in Claude Code and
  `$citi-task-study` in Codex, mirrored by `pnpm install` or `pnpm skills:sync`.
- **Documentation:** `AGENTS.md` and the `citi-playbook` routing table mention it.
