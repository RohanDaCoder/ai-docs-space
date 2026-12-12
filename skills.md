# Skills

Skills are the agent's operating knowledge. Load the ones a task needs before writing code or compositions. The HyperFrames pack is mandatory; the rest are optional depending on the work.

## Required: HyperFrames pack

The pinned bundle is installed by `bun run bootstrap` into `.skills/hyperframes/`. The CLI version is pinned in `skills.lock`.

| Skill | Load it for |
|---|---|
| `hyperframes` | the entry point for any video request; routing and the render contract |
| `hyperframes-core` | composition structure, `data-*` timing, tracks, determinism |
| `hyperframes-cli` | init, check, snapshot, preview, render, doctor |
| `hyperframes-creative` | design specs, narration, style, beat planning |
| `hyperframes-animation` | motion rules, scene blueprints, transitions |
| `hyperframes-keyframes` | seek-safe GSAP/CSS keyframes, camera moves |
| `hyperframes-registry` | installable blocks and named visual treatments |
| `hyperframes-audio` | mixing, ducking, fades, effect chains |
| `media-use` | voice, music, SFX, images, captions, media treatments |

Bootstrap command:

```bash
bun run bootstrap
```

Manual refresh (only when `skills.lock` changes):

```bash
git -C .skills/hyperframes fetch --depth 1 origin <ref>
git -C .skills/hyperframes checkout FETCH_HEAD
```

## Optional: general agent skills

Use these when the operator's environment provides them. They are not required to build a video.

| Skill | Use |
|---|---|
| `using-superpowers` | general workflow discipline |
| `find-skills` | discover additional installed skills |

Do not install a new skill stack for a task that HyperFrames already covers. Do not install Rust, fframes, Remotion, or alternative renderers.

## Loading rules

1. Read `AGENTS.md` first.
2. Load only the skills the current stage needs.
3. Read a skill's `SKILL.md` before its references.
4. Never reconstruct a workflow from memory when the skill is installed — read it.
5. If a required skill is missing, stop and report the exact install command; do not improvise a replacement.
