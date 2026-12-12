import {
  ROOT,
  capture,
  cliVersion,
  cutInfo,
  die,
  ensureDir,
  exists,
  joinPath,
  listFiles,
  log,
  parseArgs,
  relativeToRoot,
  resolveProject,
  warn,
  type Flags,
} from "./lib.ts";

const SECTIONS = ["lint", "runtime", "layout", "motion", "contrast", "craft", "audio"] as const;
type SectionName = (typeof SECTIONS)[number];

interface Finding {
  code: string;
  severity: string;
  selector?: string;
  time?: number;
  message?: string;
  fixHint?: string;
}

interface Section {
  errorCount?: number;
  warningCount?: number;
  infoCount?: number;
  findings?: Finding[];
}

interface Envelope {
  ok?: boolean;
  layout?: Section & { duration?: number };
  [key: string]: unknown;
}

function parseEnvelope(stdout: string): Envelope | null {
  const start = stdout.indexOf("{");
  const end = stdout.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(stdout.slice(start, end + 1)) as Envelope;
  } catch {
    return null;
  }
}

async function runCheck(project: string, flags: Flags): Promise<Envelope> {
  const version = await cliVersion();
  const args = ["check", project, "--json"];
  if (flags.snapshots) args.push("--snapshots");
  if (flags.at) args.push(`--at=${flags.at}`);
  if (flags.range) args.push(`--range=${flags.range}`);
  if (flags.samples) args.push(`--samples=${flags.samples}`);
  if (flags.budget) args.push(`--budget=${flags.budget}`);
  if (flags["caption-zone"]) args.push(`--caption-zone=${flags["caption-zone"]}`);
  if (flags["safe-zone"]) args.push(`--safe-zone=${flags["safe-zone"]}`);
  if (flags["no-cache"]) args.push("--no-cache");

  const result = capture("bunx", [`hyperframes@${version}`, ...args], {
    cwd: ROOT,
  });
  const envelope = parseEnvelope(result.stdout);
  if (!envelope) {
    process.stderr.write(result.stderr);
    die(`check did not return a readable JSON envelope (exit ${result.code})`);
  }
  return envelope;
}

function countSection(section: Section | undefined): {
  errors: number;
  warnings: number;
  info: number;
  findings: Finding[];
} {
  return {
    errors: section?.errorCount ?? 0,
    warnings: section?.warningCount ?? 0,
    info: section?.infoCount ?? 0,
    findings: section?.findings ?? [],
  };
}

function printFindings(name: SectionName, findings: Finding[]): void {
  for (const finding of findings) {
    const selector = finding.selector ? ` ${finding.selector}` : "";
    const time = finding.time !== undefined ? ` @${Number(finding.time).toFixed(2)}s` : "";
    log(`      ${name}: ${finding.severity} ${finding.code}${selector}${time}`);
    if (finding.message) log(`        ${finding.message}`);
    if (finding.fixHint && finding.severity === "error") log(`        fix: ${finding.fixHint}`);
  }
}

function report(project: string, envelope: Envelope, strict: boolean): number {
  log(`qa ${relativeToRoot(project)}`);

  let errors = 0;
  let warnings = 0;
  for (const name of SECTIONS) {
    const section = envelope[name] as Section | undefined;
    if (!section) continue;
    const counts = countSection(section);
    errors += counts.errors;
    warnings += counts.warnings;
    const status = counts.errors ? "FAIL" : counts.warnings ? "warn" : "ok";
    log(
      `  ${name.padEnd(9)} ${status.padEnd(4)} ${counts.errors} error  ${counts.warnings} warning  ${counts.info} info`,
    );
    if (counts.errors || counts.warnings) printFindings(name, counts.findings);
  }

  const duration = envelope.layout?.duration;
  if (duration) log(`  duration  ${Number(duration).toFixed(2)}s`);

  if (errors > 0) {
    log(`  verdict   ${errors} error(s) — fix before review`);
    return 1;
  }
  if (warnings > 0 && strict) {
    log(`  verdict   ${warnings} warning(s) — --strict turns warnings into failures`);
    return 1;
  }
  log(`  verdict   clean${warnings ? ` (${warnings} warning(s) inspected)` : ""}`);
  return 0;
}

async function runSnapshots(project: string, flags: Flags): Promise<boolean> {
  const cut = await cutInfo(project);
  const out = joinPath(cut.cutDir, "qa", "snapshots");
  await ensureDir(out);
  const at = String(flags.at || "0.5,2,4,5.9");
  const version = await cliVersion();
  const result = capture("bunx", [
    `hyperframes@${version}`,
    "snapshot",
    project,
    "--at",
    at,
    "--no-end",
    "-o",
    out,
  ]);
  if (result.code !== 0) {
    process.stderr.write(result.stderr);
    warn(`snapshot failed for ${project}`);
    return false;
  }
  const files = (await exists(out)) ? listFiles(out, "*.png") : [];
  log(`  snapshots ${files.length} frame(s) -> ${relativeToRoot(out)}`);
  return true;
}

const { positional, flags } = parseArgs(process.argv.slice(2));
if (!positional.length) {
  die("usage: bun run qa -- <project|episode-id/cut> [--snapshots] [--frames] [--json] [--strict]");
}

let failed = 0;
for (const arg of positional) {
  const project = await resolveProject(arg);
  const envelope = await runCheck(project, flags);
  if (flags.json) {
    process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
  } else {
    failed += report(project, envelope, Boolean(flags.strict));
    if (flags.frames) await runSnapshots(project, flags);
  }
}

process.exit(failed > 0 ? 1 : 0);
