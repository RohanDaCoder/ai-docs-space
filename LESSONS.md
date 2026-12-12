# LESSONS.md

An index of what each production run taught us. The lessons are the evidence the playbook evolves from.

## Format

Each lesson lives at `docs/lessons/<YYYY-MM-DD>-<slug>.md`:

```markdown
# <Title>

- Date:
- Episode / cut:
- Environment: cores / RAM / disk / network / CLI version
- Outcome: duration, size, first-pass check errors, render minutes

## What worked

## What failed
Include the exact command, log line, frame, or metric. No unsupported claims.

## Rule changes proposed
Link the `PLAYBOOK.md` diff and the metric that justifies it.

## Experiments
Hypothesis, metric, success threshold, expiry.
```

## Index

| Date | Lesson | Playbook change |
|---|---|---|
| 2026-12-12 | [Workspace bootstrap](docs/lessons/2026-12-12-workspace-bootstrap.md) | v0.1 baseline |
| 2026-12-12 | [CI bootstrap and optional tools](docs/lessons/2026-12-12-ci-bootstrap-optional-tools.md) | none (bug fix) |

## Rules

- Append-only. Do not rewrite history to make a later decision look inevitable.
- One lesson can support several rule changes; cite the specific section.
- A rule with no lesson is a preference. Label it as such or remove it.
- Metrics come from `metrics/runs.jsonl` on the `status` branch, not from memory.
