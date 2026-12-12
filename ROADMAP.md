# ROADMAP.md

Human priorities. Issues are the execution queue; this file explains why the queue looks the way it does.

## Now — Phase 1: foundation

- [x] Repository scaffold and rules (`AGENTS.md`, `CONTRIBUTING.md`, playbook)
- [x] Brand presets and OFL font pack
- [x] Episode, cut, QA, render, and CI tooling
- [x] Thumbnail prompt and manual TTS cue contracts
- [x] Blank long-form and short cuts that pass `check`
- [ ] CI validation + render on the scaffold PR
- [ ] Automation protocol dry run (issue → claim → PR → status)

## Next — Phase 2: first episode

- [ ] Pick the first story and post an `[Episode]` issue
- [ ] Research dossier with sourced facts and public-domain assets
- [ ] Bengali narration verified with ASR before bulk synthesis
- [ ] Long-form cut to 0 check errors and a reviewed preview
- [ ] Two shorts cut from the long-form's strongest beats
- [ ] Delivery render + GitHub Release

## Later — Phase 3: compounding

- [x] Consolidate lessons into playbook v0.2
- [x] Add the TTS style and expression contract
- [ ] Add the English voice to the verified registry
- [ ] Experiment: caption grouping and reading speed
- [ ] Experiment: render concurrency and segment strategy
- [ ] Optional: local GPU stills behind a flag, never required

## Non-goals

- A second renderer or a Rust pipeline
- Paid APIs on the critical path
- Auto-merging episode content
- Committing video files to git
- A web dashboard before the file protocol works
