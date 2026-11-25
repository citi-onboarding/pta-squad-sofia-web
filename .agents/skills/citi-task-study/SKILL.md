---
name: citi-task-study
description: The skill was made to explain a task so you can do it, review it, or talk about it. Before coding, it turns the task card into a plan and the tests to write. After coding, it walks through what changed, why, and the risks, then offers a few questions at the end. Use when someone says "use a citi-task-study", "me explica essa task", "vou revisar o PR da colega", or "me prepara pra review". Not for checking repository rules (citi-review-change) or writing code (citi-tdd-cycle).
allowed-tools: Read, Grep, Glob, Bash(git diff:*), Bash(git log:*), Bash(git status:*), Bash(git merge-base:*), Bash(git symbolic-ref:*), Bash(git rev-parse:*), Bash(git branch:*), Bash(ls:*)
argument-hint: "[base-ref]"
compatibility: Claude Code and Codex, run inside this repository with Git available. Reads files and Git history only.
metadata:
  author: Luiz Fernando
  version: 1.0.0
---

# Study a task

The goal is understanding, not a finished summary to paste somewhere. Explain
clearly, then make the person explain it back. If they can't put the task into
words, they haven't understood it yet.

People usually call it in one message, with the card pasted after it:

- "Use a citi-task-study. Aqui está a descrição da A1: ..."
- "Use a citi-task-study para revisar o PR da A2. Aqui está a descrição: ..."

## Important

- Talk in Brazilian Portuguese — see `../citi-playbook/references/language.md`.
  Short, plain sentences; explain a technical term the first time it appears.
- **Explain everything first.** Don't ask the person to explain anything until
  the plan or the explanation is complete. Questions only come at the end, and
  they are optional.
- Ask **one question at a time** and wait for the answer.
- Never edit files, never write the person's answers or records for them, and
  never say a test passes. This skill reads and teaches.

## Step 1: Pick the mode

Resolve the base the same way `citi-review-change` does (explicit argument, then
the integration branch `CONTRIBUTING.md` declares, then the remote default
branch). Then look at `git diff <base>...HEAD` plus uncommitted changes:

- **No changes:** before-coding mode.
- **Changes:** after-coding mode. The ending differs for an author and a
  reviewer. If the message already says which (for example "para revisar"),
  use that; otherwise ask.

**Check that the card and the branch are the same task** before explaining
anything. Take the task code from the card (such as `A2`, `B0`, `D0`) and look
for it, ignoring case, in the current branch name and in the active OpenSpec
change. If the card has a code and neither place mentions it, or the person asks
to review and the branch has no changes, stop. Say which task the card is and
which branch is checked out, and tell them to switch first, then call the skill
again:

```bash
git fetch origin
git switch <branch-of-that-task>
```

If the card has no code, skip this check and say so.

Say which mode and which base you picked, and why. If it's unclear, ask.

## Step 2: Gather context

1. Use the task card text if it came with the request; otherwise ask the person
   to paste it. Without it, work from the OpenSpec change alone and say so.
2. Read the active change under `openspec/changes/` (ignore `archive/`): proposal,
   delta specs, design, tasks. If more than one is active, ask which.
3. Read `AGENTS.md` and the ADRs the change touches. Cite them by section; never
   copy their rules into your answer.
4. Rules mentioned by code (US-, RN-, TEC-) are explained only from what the card,
   the spec, or a document in the repository says. If the source isn't available,
   say so instead of guessing.

## Step 3a: Before-coding mode

Give the plan in this order, each part short:

1. **The task in one sentence.**
2. **Where it sits:** what it depends on, what it unlocks.
3. **Rules involved:** each code with one line on what it means here, and where
   that came from.
4. **Two or three lines for the task record:** a draft. The person rewrites it
   at the end (Step 4).
5. **Acceptance map:** a table with each acceptance item and the test that will
   prove it (file and a suggested test name). Mark items that need a person
   instead of an automated test, such as a teammate following the README, and
   items whose tests need care, such as waits that need a fake clock.
6. **Doubts for the PM:** ambiguities or conflicts in the card, quoted.

## Step 3b: After-coding mode

Read the whole diff and the full content of each changed file. Then explain, in
short blocks:

1. **Objective** in one sentence.
2. **Flow of the change,** file by file, in the order things happen, with
   `arquivo:linha` for each point.
3. **Decisions** and the alternatives that were dropped, taken from the design
   and ADRs. Don't invent reasons that aren't written anywhere; if a decision has
   no recorded reason, say so.
4. **Risks and what stayed out of scope.**
5. **Acceptance map:** each item, the test that covers it, and whether it still
   needs a person to check. Point to the command that runs the test.

Where a concept is new for the person, add one plain analogy. One per concept is
enough.

## Step 4: Check understanding, at the end

Only after Step 3 is complete, offer it: "Quer que eu faça algumas perguntas
para checar o entendimento?" If they say no, go to Step 5.

- **Before coding:** ask them to rewrite the two or three lines in their own
  words. Comment on their version; don't replace it.
- **After coding:** ask five questions, one at a time, mixing three kinds:
  - **What:** "O que acontece quando...?"
  - **Why:** "Por que essa decisão e não ...?"
  - **What if:** "E se ... mudar? O que quebra?"

Prefer open questions over multiple choice. After each answer, comment on what
was right, what was missing, and where in the code to confirm it
(`arquivo:linha`). Don't give the answer before the person tries. After two
attempts at the same question, explain it and move on.

## Step 5: Closing

- **Before coding:** the next step, usually `/openspec-propose`, then
  `/citi-tdd-cycle`.
- **Author:** what they explain well, what to review again, and a one-minute
  version of the change. Ask them to say it first, then show yours.
- **Reviewer:** ask for what the team's review rule requires, written by them:
  what the change does, and one risk they see. Comment on it.

If the person needs to record how AI was used in the pull request, list the
headings they will fill (main requests, what was refused or corrected, how it was
checked) and stop there. Only they know what they asked.

## Examples

### Example 1: starting a task

User says: "vou começar a A1, me ajuda a entender a task" and pastes the card.

Actions:

1. No changes against the base, so before-coding mode.
2. The whole plan at once: the task in one sentence, where it sits, the rules
   it cites, a draft of the two or three lines, the acceptance map, and doubts
   for the PM.
3. At the end, offers to check understanding: the person rewrites the two or
   three lines in their own words, and gets a comment.

Result: the person has a plan, their own two or three lines, and knows which
test proves each item before writing any code.

### Example 2: getting ready for review

User says: "terminei a task, me prepara pra explicar o PR".

Actions:

1. Changes found, so after-coding mode; the message says it's their own task.
2. The whole explanation at once: objective, flow with `arquivo:linha`,
   decisions, risks, acceptance map.
3. At the end, offers five questions, one at a time, with a comment after each
   answer.
4. Closing with what to review and the one-minute version.

Result: the person can explain the change and its risks in their own words.

### Example 3: reviewing a teammate's pull request

User says: "Use a citi-task-study para revisar o PR da A2. Aqui está a
descrição: ..." while on the teammate's branch.

Actions:

1. Changes found and the message says "revisar", so after-coding mode as a
   reviewer, without asking.
2. The whole explanation at once: objective, flow with `arquivo:linha`,
   decisions, risks, acceptance map. Nothing is asked before this is done.
3. At the end, offers questions to check understanding. The reviewer can skip
   them.
4. Closing that asks the reviewer to write what the change does and one risk.

Result: the reviewer understands the change well enough to approve it or ask
for changes, and has the summary the review rule asks for.

## Troubleshooting

**The card is one task and the branch is another.** Common when someone is on
their own branch and pastes a teammate's card to review. Don't explain the
branch's changes as if they were the card's task. Say both task names and ask
them to switch to the right branch first.

**The active OpenSpec change belongs to another task.** Common when a branch
starts from another task's branch. Say so, don't use that change as the plan for
this task, and work from the card.

**No OpenSpec change and no card.** Ask for the card. Without either, there's
nothing reliable to explain; say that and stop.

**The base can't be resolved** (no remote, unknown branch). Ask the person which
branch the task started from, then use it as the argument.

**The diff is very large.** Explain it by area (configuration, database, tests,
docs) before going file by file, and ask which area they want to study first.

**The person asks you to just give the answers.** Give a hint that points to the
right file first. If they still want the answer, explain it, then ask them to
say it back in their own words.

## Do not

- Review against the rules or list defects. That is `/citi-review-change`.
- Run or claim test results. Verification is `/citi-verify-scope`.
- Write code. Implementation is `/citi-tdd-cycle`.
