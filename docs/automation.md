# Automation

The operator's guide to the scheduled agent. The agent's own runbook is `AUTONOMY.md`.

## Scheduler

Five fixed runs per day, local time (for example 01:00, 06:00, 11:00, 16:00, 21:00). The scheduler:

1. clones the repository into a fresh sandbox,
2. passes the prompt from `AUTONOMY.md`,
3. enforces a wall-clock limit,
4. records the exit state.

If you use GitHub Actions cron instead, the equivalent is `0 1,6,11,16,21 * * *` UTC. GitHub's schedule is best-effort and can drift.

## Labels

| Label | Meaning |
|---|---|
| `agent:ready` | approved for pickup |
| `agent:in-progress` | claimed, branch/PR active |
| `agent:review` | PR ready for a human |
| `agent:blocked` | missing information |
| `needs-human` | escalated, do not touch |
| `episode` / `task` / `experiment` | work type |
| `priority:P0/P1/P2` | pickup order |
| `cut:longform` / `cut:short` | requested render |

Sync them with `bun run agent -- labels` after editing `.github/labels.yml`.

## Lease

`.agent/state.json` on the `status` branch:

```json
{
  "runId": "20261212T060000Z-42",
  "issue": 42,
  "startedAt": "2026-12-12T06:00:00Z",
  "expiresAt": "2026-12-12T07:30:00Z",
  "cyclesToday": 2
}
```

Rules:

- A fresh lease blocks other cycles.
- A lease older than 90 minutes is stale and may be reclaimed.
- The lease is released in the final step, including on failure.
- `cyclesToday` resets at UTC midnight and caps the day at five.

## Status branch

An orphan branch, written only by the cycle:

```
STATUS.md
.agent/state.json
docs/progress/YYYY-MM.md
metrics/runs.jsonl
```

`bun run agent -- status` regenerates it from live GitHub state plus the lease. It commits with `chore(status): cycle <run-id> [skip ci]` and pushes. If the push fails, the cycle reports it; it never force-pushes.

## Manual repository settings

These cannot be enforced by a file; set them once:

- Protect `main`: require PR, require checks, require review, dismiss stale approvals, no force-push, no deletion.
- Require conversation resolution.
- Disable auto-merge for episode content.
- Enable branch protection bypass only for the status bot if `STATUS.md` lives on `main` (this repo uses the status branch instead).
- Restrict who can push tags matching `release/**`.
- Require approval for first-time contributors.

## Token

Use a fine-grained PAT scoped to this repository with:

- Contents: read and write
- Issues: read and write
- Pull requests: read and write
- Metadata: read

Store it as `GH_TOKEN` in the scheduler and as a repository secret only for the release workflow if it needs one. Never echo it. Rotate any token that has appeared in a prompt or a log.

## Dry run

Before enabling the schedule:

1. Create a `[Task] Dry run` issue with `agent:ready`.
2. Run one cycle manually.
3. Verify: branch created, PR opened, `status` updated, lease released, label moved to `agent:review`.
4. Run a second cycle immediately. It must refuse to double-claim.
5. Close the test PR and issue.

## Circuit breaker

If the last five cycles have fewer than three successes, the scheduler pauses and opens a `needs-human` issue. Resume only after the cause is fixed and recorded in `docs/lessons/`.

## Cost

Deterministic work is free on a public repository. The model call is the only cost; budget five cycles per day and stop at 45 minutes per cycle.
