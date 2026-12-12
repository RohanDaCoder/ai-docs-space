import {
  ROOT,
  capture,
  die,
  ensureDir,
  exists,
  joinPath,
  log,
  nowIso,
  parseArgs,
  readJson,
  readText,
  removePath,
  warn,
  writeJson,
  writeText,
  type Flags,
} from "./lib.ts";

const STATUS_BRANCH = "status";
const LEASE_MINUTES = 90;
const CYCLES_PER_DAY = 5;
const WORKTREE = joinPath(ROOT, ".agent", "status");
const IDENTITY = ["-c", "user.name=ai-docs agent", "-c", "user.email=agent@users.noreply.github.com"];

interface LeaseState {
  runId: string;
  issue: number;
  startedAt: string;
  expiresAt: string;
  cyclesToday: number;
}

function git(args: string[]): ReturnType<typeof capture> {
  return capture("git", args, { cwd: ROOT });
}

function fetchStatus(): boolean {
  return git(["fetch", "--depth", "1", "origin", STATUS_BRANCH]).code === 0;
}

function remoteState(): LeaseState | null {
  const result = git(["show", `origin/${STATUS_BRANCH}:.agent/state.json`]);
  if (result.code !== 0) return null;
  try {
    return JSON.parse(result.stdout) as LeaseState;
  } catch {
    return null;
  }
}

function leaseAge(state: LeaseState | null): number | null {
  if (!state?.startedAt) return null;
  const started = Date.parse(state.startedAt);
  return Number.isNaN(started) ? null : (Date.now() - started) / 60000;
}

function freshLease(state: LeaseState | null): LeaseState | null {
  const age = leaseAge(state);
  if (age === null || age > LEASE_MINUTES) return null;
  const expires = Date.parse(state?.expiresAt ?? "");
  if (!Number.isNaN(expires) && expires < Date.now()) return null;
  return state;
}

function runId(issue: number): string {
  return `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z-${issue}`;
}

function printLease(state: LeaseState | null, fresh: boolean): void {
  if (!state) {
    log("lease  free (no state on the status branch)");
    return;
  }
  const age = leaseAge(state);
  log(
    `lease  ${fresh ? "HELD" : "stale"}  issue #${state.issue}  run ${state.runId}  age ${age === null ? "?" : age.toFixed(0)}m`,
  );
  if (fresh) log(`       expires ${state.expiresAt}`);
}

function cmdLeaseCheck(flags: Flags): void {
  const fetched = fetchStatus();
  if (!fetched) warn(`status branch "${STATUS_BRANCH}" is not reachable; treating the lease as free`);
  const state = fetched ? remoteState() : null;
  const fresh = freshLease(state);
  const cycles = Number(state?.cyclesToday ?? 0);

  if (flags.json) {
    process.stdout.write(`${JSON.stringify({ state, fresh: Boolean(fresh), cycles }, null, 2)}\n`);
  } else {
    printLease(state, Boolean(fresh));
    log(`cycles ${cycles}/${CYCLES_PER_DAY}`);
  }

  if (fresh) process.exit(2);
  if (cycles >= CYCLES_PER_DAY && !flags.force) {
    if (!flags.json) log("daily cycle cap reached; pass --force only for an operator override");
    process.exit(3);
  }
}

async function ensureWorktree(): Promise<string> {
  if (await exists(joinPath(WORKTREE, ".git"))) return WORKTREE;
  if (await exists(WORKTREE)) {
    git(["worktree", "remove", "--force", WORKTREE]);
    await removePath(WORKTREE);
  }
  await ensureDir(joinPath(ROOT, ".agent"));
  const hasRemote = git(["rev-parse", "--verify", `origin/${STATUS_BRANCH}`]).code === 0;
  const add = hasRemote
    ? git(["worktree", "add", "-B", STATUS_BRANCH, WORKTREE, `origin/${STATUS_BRANCH}`])
    : git(["worktree", "add", "--detach", WORKTREE]);
  if (add.code !== 0) {
    process.stderr.write(add.stderr);
    die("could not create the status worktree");
  }
  if (!hasRemote) {
    const orphan = capture("git", ["-C", WORKTREE, "checkout", "--orphan", STATUS_BRANCH]);
    if (orphan.code !== 0) die("could not create the orphan status branch");
  }
  return WORKTREE;
}

async function withStatus<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await ensureWorktree();
  try {
    return await fn(dir);
  } finally {
    git(["worktree", "remove", "--force", WORKTREE]);
    await removePath(WORKTREE);
  }
}

interface GhIssue {
  number: number;
  title: string;
  updatedAt?: string;
  labels?: Array<{ name: string }>;
}

interface GhPull {
  number: number;
  title: string;
  isDraft?: boolean;
  updatedAt?: string;
}

function ghJson<T>(args: string[]): T | null {
  const result = capture("gh", args, { cwd: ROOT });
  if (result.code !== 0) return null;
  try {
    return JSON.parse(result.stdout) as T;
  } catch {
    return null;
  }
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

async function renderStatus(dir: string, state: LeaseState | null): Promise<void> {
  const issues = ghJson<GhIssue[]>([
    "issue",
    "list",
    "--state",
    "open",
    "--limit",
    "40",
    "--json",
    "number,title,labels,updatedAt",
  ]);
  const pulls = ghJson<GhPull[]>([
    "pr",
    "list",
    "--state",
    "open",
    "--limit",
    "20",
    "--json",
    "number,title,isDraft,updatedAt",
  ]);

  const lines = [
    "# Status",
    "",
    `Updated ${nowIso()}`,
    "",
    "## Lease",
    "",
    state
      ? `- Issue #${state.issue} — run \`${state.runId}\` — started ${state.startedAt}`
      : "- Free. The next cycle may claim one issue.",
    "",
    "## Queue",
    "",
  ];

  if (issues) {
    lines.push("| Issue | Title | Labels | Updated |", "|---|---|---|---|");
    for (const issue of issues) {
      const labels = (issue.labels ?? []).map((label) => label.name).join(", ");
      lines.push(
        `| #${issue.number} | ${cell(issue.title)} | ${cell(labels) || "—"} | ${issue.updatedAt ?? "—"} |`,
      );
    }
    if (!issues.length) lines.push("| — | No open issues | — | — |");
  } else {
    lines.push("_gh is unavailable; issue list not refreshed._");
  }

  lines.push("", "## Open pull requests", "");
  if (pulls) {
    lines.push("| PR | Title | Draft | Updated |", "|---|---|---|---|");
    for (const pull of pulls) {
      lines.push(
        `| #${pull.number} | ${cell(pull.title)} | ${pull.isDraft ? "yes" : "no"} | ${pull.updatedAt ?? "—"} |`,
      );
    }
    if (!pulls.length) lines.push("| — | No open pull requests | — | — |");
  } else {
    lines.push("_gh is unavailable; PR list not refreshed._");
  }

  lines.push(
    "",
    "## Guardrails",
    "",
    "- WIP = 1 issue per cycle; never merge.",
    "- Five cycles per UTC day; 90 minute lease.",
    "- Draft renders on PRs; delivery renders on `release/**` tags.",
    "",
    "## Links",
    "",
    "- Playbook: `PLAYBOOK.md` on `main`",
    "- Autonomy: `AUTONOMY.md`",
    "- Lessons: `docs/lessons/`",
    "",
  );

  await writeText(joinPath(dir, "STATUS.md"), lines.join("\n"));
}

async function progressFile(dir: string): Promise<string> {
  const month = nowIso().slice(0, 7);
  const path = joinPath(dir, "docs", "progress", `${month}.md`);
  if (!(await exists(path))) {
    await writeText(
      path,
      `# Progress — ${month}\n\n| Time (UTC) | Run | Issue | Action | Outcome | Next |\n|---|---|---|---|---|---|\n`,
    );
  }
  return path;
}

async function publish(dir: string, message: string): Promise<void> {
  if (capture("git", ["-C", dir, "add", "-A"]).code !== 0) die("could not stage status files");
  const diff = capture("git", ["-C", dir, "status", "--porcelain"]);
  if (!diff.stdout.trim()) {
    log("status  no changes");
    return;
  }
  const commit = capture("git", ["-C", dir, ...IDENTITY, "commit", "-m", message]);
  if (commit.code !== 0) {
    process.stderr.write(commit.stderr);
    die("could not commit the status branch");
  }
  const push = capture("git", ["-C", dir, "push", "origin", `HEAD:refs/heads/${STATUS_BRANCH}`]);
  if (push.code !== 0) {
    process.stderr.write(push.stderr);
    die("could not push the status branch (no force-push fallback)");
  }
  log(`status  pushed ${STATUS_BRANCH}`);
}

async function cmdClaim(flags: Flags): Promise<void> {
  const issue = Number(flags.issue);
  if (!issue) die("usage: bun run agent -- claim --issue <number>");
  fetchStatus();
  const state = remoteState();
  const held = freshLease(state);
  if (held && !flags.force) die(`lease held by issue #${held.issue} until ${held.expiresAt}`);
  const sameDay = state?.startedAt?.slice(0, 10) === nowIso().slice(0, 10);
  const cycles = sameDay ? Number(state?.cyclesToday ?? 0) : 0;

  const next: LeaseState = {
    runId: runId(issue),
    issue,
    startedAt: nowIso(),
    expiresAt: new Date(Date.now() + LEASE_MINUTES * 60000).toISOString(),
    cyclesToday: cycles + 1,
  };

  await withStatus(async (dir) => {
    await writeJson(joinPath(dir, ".agent", "state.json"), next);
    await renderStatus(dir, next);
    const progress = await progressFile(dir);
    const row = `| ${next.startedAt} | ${next.runId} | #${issue} | claim | in progress | build, qa, PR |\n`;
    await writeText(progress, (await readText(progress)) + row);
    await publish(dir, `chore(status): claim #${issue} ${next.runId} [skip ci]`);
  });

  log(`claim   #${issue}  ${next.runId}`);
  log(`expires ${next.expiresAt}`);
}

async function cmdRelease(flags: Flags): Promise<void> {
  const issue = Number(flags.issue) || null;
  const outcome = String(flags.outcome || "released");
  await withStatus(async (dir) => {
    const state = await readJson<LeaseState | null>(joinPath(dir, ".agent", "state.json"), null);
    const target = issue ?? state?.issue ?? null;
    const progress = await progressFile(dir);
    await writeText(
      progress,
      (await readText(progress)) +
        `| ${nowIso()} | ${state?.runId ?? "manual"} | ${target === null ? "—" : `#${target}`} | release | ${outcome} | next cycle |\n`,
    );
    if (await exists(joinPath(dir, ".agent", "state.json"))) {
      await removePath(joinPath(dir, ".agent", "state.json"));
    }
    await renderStatus(dir, null);
    await publish(dir, `chore(status): release ${target === null ? "" : `#${target}`} ${state?.runId ?? ""} [skip ci]`.trim());
  });
  log(`release ${issue === null ? "" : `#${issue}`}`.trim());
}

async function cmdStatus(): Promise<void> {
  fetchStatus();
  const state = remoteState();
  await withStatus(async (dir) => {
    await renderStatus(dir, freshLease(state));
    await publish(dir, "chore(status): refresh [skip ci]");
  });
  log("status  refreshed");
}

interface LabelDefinition {
  name: string;
  color: string;
  description: string;
}

function parseLabels(text: string): LabelDefinition[] {
  const labels: LabelDefinition[] = [];
  for (const block of text.split(/\n(?=- )/)) {
    const name = block.match(/^-\s+name:\s*["']?(.+?)["']?\s*$/m)?.[1];
    if (!name) continue;
    const color = block.match(/^\s+color:\s*["']?([0-9a-fA-F]{6})["']?\s*$/m)?.[1] ?? "ededed";
    const description = block.match(/^\s+description:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? "";
    labels.push({ name, color, description });
  }
  return labels;
}

async function cmdLabels(): Promise<void> {
  const path = joinPath(ROOT, ".github", "labels.yml");
  if (!(await exists(path))) die("missing .github/labels.yml");
  const labels = parseLabels(await readText(path));
  if (!labels.length) die("no labels parsed from .github/labels.yml");
  if (capture("gh", ["auth", "status"]).code !== 0) die("gh is not authenticated; cannot sync labels");

  let failed = 0;
  for (const label of labels) {
    const result = capture("gh", [
      "label",
      "create",
      label.name,
      "--color",
      label.color,
      "--description",
      label.description,
      "--force",
    ]);
    if (result.code !== 0) {
      failed += 1;
      warn(`label failed: ${label.name}`);
    }
  }
  log(`labels  ${labels.length - failed}/${labels.length} synced`);
  if (failed) process.exit(1);
}

function cmdBoard(flags: Flags): void {
  const limit = Number(flags.limit || 10);
  const issues = ghJson<GhIssue[]>([
    "issue",
    "list",
    "--state",
    "open",
    "--limit",
    String(limit),
    "--json",
    "number,title,labels",
  ]);
  if (!issues) die("gh is unavailable");
  for (const issue of issues) {
    const labels = (issue.labels ?? []).map((label) => label.name).join(",");
    log(`#${issue.number}  ${issue.title}  [${labels}]`);
  }
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const command = positional[0] || "lease-check";

if (command === "lease-check") cmdLeaseCheck(flags);
else if (command === "claim") await cmdClaim(flags);
else if (command === "release") await cmdRelease(flags);
else if (command === "status") await cmdStatus();
else if (command === "labels") await cmdLabels();
else if (command === "board") cmdBoard(flags);
else {
  die("usage: bun run agent -- lease-check|claim --issue N|release --issue N|status|labels|board");
}
