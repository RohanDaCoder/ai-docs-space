# AUTONOMY.md

The protocol for one unattended cycle. The scheduler runs this prompt five times a day; the run must be boring, bounded, and recoverable.

## Prompt the scheduler sends

> Read `AGENTS.md`, `CONTRIBUTING.md`, `skills.md`, `PLAYBOOK.md`, and this file. Execute exactly one cycle. Stop at `agent:review`; never merge.

## 1. Preflight

- Read the files above in order. Do not skip `PLAYBOOK.md`.
- Confirm `bun --version` works. If not, stop and report.
- Run `bun run bootstrap` only if `.skills/` is missing or `skills.lock` changed.
- Verify `gh auth status`. Never print the token.
- Check free disk. Below 2 GB: stop and report.
- Fetch the status branch (see § 7). If the lease is fresh (under 90 minutes), exit cleanly — another cycle owns the slot.
- Read the daily counter. At 5 cycles, exit cleanly.

## 2. Select exactly one issue

```bash
gh issue list --repo "$GH_REPO" \
  --label "agent:ready" \
  --state open \
  --json number,title,labels,createdAt,body \
  --limit 50
```

Pick one:

1. `needs-human` and `agent:blocked` are excluded.
2. `priority:P0` before `P1` before `P2`.
3. Within a priority, oldest first.
4. If an `agent:in-progress` issue has an open PR, continue that issue instead of starting a new one (WIP=1).

If no issue qualifies: update status, release the lease, exit.

## 3. Claim

- Validate the issue body has the required fields for its type. If not: comment what is missing, add `agent:blocked`, release the lease, exit.
- Add `agent:in-progress`.
- Comment: `Claimed by cycle <run-id> at <UTC timestamp>. Budget: 45 minutes.`
- Write the lease to the status branch: `{ runId, issue, startedAt, expiresAt: +90m }`.

## 4. Branch

- Branch: `issue/<number>-<slug>` from `origin/main`.
- If the branch exists, fetch and continue it. Never force-push.
- Commit after each verified step with a Conventional Commit, then push immediately.

## 5. Work

- Follow the issue's acceptance criteria. If it is an `[Episode]` issue, create the episode with `bun run new` and the requested cuts with `bun run cut`.
- Stay in scope: the issue's files plus its episode folder. Never touch `main` directly.
- Protected paths (`PLAYBOOK.md`, `AGENTS.md`, `.github/`, `scripts/`) may only change in a PR that cites a lesson.
- Stop if a file exceeds 25 MB or disk drops below 2 GB.

## 6. Verify

```bash
bun run qa -- <project>
bun run playbook lint
bun run ci -- verify-files <episode-id>
```

- 0 errors required. Warnings need a fix or a written reason in the PR.
- Inspect snapshots. Record the review in the cut's `qa/vlm-review.md`.
- Do not render delivery quality locally; CI owns the canonical render.

## 7. Report

- Open or update one PR. Link the issue with `Closes #N`.
- Fill the PR template: summary, QA result, snapshots, playbook change or "none".
- On the status branch, update:
  - `STATUS.md` (Now / Queue / In review / Blocked / Recently shipped / Health)
  - `docs/progress/YYYY-MM.md` (one line: time, issue, action, outcome, next)
  - `metrics/runs.jsonl` (run id, issue, duration, outcomes, check errors, render minutes)
  - `.agent/state.json` (clear lease, increment counter)
- Add `agent:review` and remove `agent:in-progress`.
- Release the lease even on failure.

## 8. Failure and escalation

- First failure: comment the exact command and output, keep working if the fix is clear.
- Second failure on the same issue: add `needs-human`, remove `agent:in-progress`, release the lease, exit.
- If `main` is red: fix `main` or escalate. Do not stack new work.
- If the circuit breaker shows <50% success over the last five cycles: pause the schedule, open a `needs-human` status issue.

## 9. Never

- Never merge a PR, close an issue without a merged PR, or delete a branch you did not create.
- Never force-push.
- Never commit `.env`, tokens, renders, or deliverables.
- Never install a second renderer or a new skill stack.
- Never write non-English agent prose.
- Never exceed the cycle budget silently.

## 10. Status branch

The `status` branch is an orphan branch written only by the final step:

```
STATUS.md
.agent/state.json
docs/progress/YYYY-MM.md
metrics/runs.jsonl
```

Read it with:

```bash
git fetch origin status
git show origin/status:.agent/state.json
```

Write it with `bun run agent -- status`. The command handles the worktree, commit, and push. If the branch does not exist, create it. If push fails, report it; never retry with force.

## Run ID

`<YYYYMMDDTHHMMSSZ>-<issue-number>` — short, sortable, and unique enough for a lease and a log line.
