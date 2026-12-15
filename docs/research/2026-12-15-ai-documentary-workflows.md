# AI documentary / faceless-video workflows — external research vs this repo

Date: 2026-12-15
Scope: research only. No code in this repository was changed for this report.
Local baseline read in full: `AGENTS.md`, `PLAYBOOK.md`, `docs/pipeline.md`,
`docs/style-guide.md`, `docs/voices.md`, `docs/tts.md`, `docs/thumbnails.md`,
`docs/platform-specs.md`, plus `docs/assets.md`, `docs/sources.md`,
`docs/social.md`, `docs/captions.md` and `templates/retro.md` for gap checks.

Access method note: the integrated web-search tool returned no results on
every query attempted, and Bing web/video search returned locale-spam
results. Sources were therefore discovered via YouTube search-result pages
and fetched directly, and every URL in the source list was fetched and
verified live on 2026-12-15. For YouTube videos, only the watch-page title,
channel, duration, description and chapters were accessible. **No
transcripts, audio, or frames were reviewed, and no video content beyond
description/chapter text is claimed anywhere below.** Where a description
was truncated in the fetch or a claim appears only in a chapter title, that
limit is stated at the claim.

## Executive summary

1. Common AI-documentary practice is master-prompt / one-click automation: niche selection, idea list, script, AI or stock visuals, TTS voice, CapCut/MoviePy assembly, automated upload — speed and volume first (Jacksons AI, WilliamPrompts, SpotLight, Mr Hassnain descriptions).
2. This repo inverts that order: sourced research dossier, license/watermark/factual-match gates, deterministic HyperFrames build, human-approved release — slower, but reproducible and auditable (`PLAYBOOK.md` sections 2, 4, 6, 7).
3. The largest external risk is policy, not tooling: YouTube monetization now explicitly rejects mass-produced/generic/template and generic-AI content, and realistic GenAI content must be disclosed at upload (official YouTube help pages).
4. Thumbnail practice has matured around YouTube's native A/B test (up to 3 titles/thumbnails, winner by watch-time share, ~2 weeks, long-form only); this repo has a strong single-thumbnail prompt package but no variant/test workflow.
5. Retention practitioners describe cutting dead pauses, a pattern interrupt roughly every 20 seconds, and re-hooks at the quarter marks; our style guide instead prescribes slow purposeful motion and cuts on sentence boundaries, so this needs a measured experiment, not wholesale adoption.
6. Voice: paid expressive TTS (ElevenLabs audio tags, multi-model tiers) vs free/local engines (edge-tts, Kokoro). Bengali appears in none of the fetched ElevenLabs v2/Flash language lists or Kokoro's language list, so our ASR-verified edge-tts Bengali voice is a genuine advantage.
7. Visuals: creators commonly use Pexels/Pixabay stock APIs plus Google Flow / Runway AI b-roll; Runway's own credit math makes minute-scale AI b-roll expensive, while this repo's public-domain/CC + typography fallback avoids both cost and fake-archival risk.
8. Shorts best practice from YouTube itself is a funnel, not just reach: link the Short to the long-form video (Related Video), with a clear call to action; our script-first Short is strong but the linking step is missing locally.
9. The biggest structural gap is the analytics feedback loop: Reach/retention/A-B data flowing into the next episode's brief and script. Our pipeline ends at release and `templates/retro.md` records production metrics only.
10. Recommendation in one line: keep HyperFrames + research gates; add P0 disclosure decision, thumbnail A/B variants, Shorts-to-longform link and a re-hook experiment for the next episode, then a manual analytics retro (P1), with any paid AI b-roll only as a capped, disclosed pilot (P2).

## Workflow map: common practice vs ours

| Stage | Common external practice (evidence in per-stage section) | This repo (`docs/pipeline.md` stage) | Verdict |
|---|---|---|---|
| 0. Intake / topic | Pick a niche, generate 10 ideas, pick one (master-prompt tutorials) | GitHub `[Episode]` issue → `BRIEF.md`, one-sentence promise, audience, language, sources (`pipeline.md` §0) | Ours is narrower and more accountable; external practice generates options faster |
| 1. Research | LLM research inside the master prompt; fact-checking rarely a named gate in fetched descriptions | Dated `research.md` dossier; every narration claim traces to it; unknowns marked unknown (§1, `PLAYBOOK.md` §2.5) | **We are ahead.** This is also our main defence under the inauthentic-content policy |
| 2. Script / hook | Script from master prompt; retention re-hooks and pattern interrupts described by editing creators | Cold open 0–20 s, stakes, 3–6 chapters, turn, payoff, quiet beat; Short hook 0–3 s, turn, payoff, loop (`style-guide.md`) | Structure comparable; explicit re-hook/pattern-interrupt mechanics are missing locally |
| 3. Voice | ElevenLabs (paid, expressive tags) or free Kokoro/edge-tts in automation stacks | Agent writes cue sheet; operator converts manually or via Speechify script; ASR round-trip verification before trust (`voices.md`, `tts.md`) | Verification discipline is ours alone; expressive control and speed are theirs |
| 4–5. Shot list / assets | Pexels/Pixabay API stock, Bing image search, Google Flow / Runway generated scenes, Descript stock library | PD/CC0/CC-BY sources first, four gates (license, watermark, factual match, resolution), typography fallback, AI stills optional (`assets.md`, `PLAYBOOK.md` §4) | We trade visual abundance for license/factual safety |
| 6. Build / edit / captions | CapCut/Premiere timeline, Descript text-based editing, MoviePy in GitHub automation repos | One paused GSAP timeline in HyperFrames HTML, VO-manifest timings as truth, generated burned-in captions (`pipeline.md` §6, `captions.md`) | Ours is deterministic and git-versioned; theirs is faster to iterate visually |
| 7. QA | Creator tutorials rarely describe a pre-render QA gate in fetched descriptions | `bun run qa` to 0 errors, snapshot inspection, `qa/vlm-review.md`, FFprobe + loudness (`pipeline.md` §7, `PLAYBOOK.md` §6–7) | **We are ahead** |
| 8. Package / upload | LLM-generated titles/tags/descriptions, cross-platform auto-upload in automation repos | `metadata.md` scaffold (3–5 title options, chapters, credits), unlisted-by-default YouTube API upload with dry-run, manual publish (`platform-specs.md`, `social.md`) | Their automation is faster; our safety checks (quota, thumbnail retry, no CI uploading) are stronger. No GenAI-disclosure or Shorts-link step locally |
| 9. Analytics → next episode | Watch-time-share A/B results, retention graphs, Reach traffic sources used to pick the next video (per creator descriptions and official help) | Pipeline ends at release; `retro.md` covers build outcome/cost only; analytics explicitly out of scope in the social-upload spec | **Main gap** |

## Per-stage tips and tricks, with sources

### 1. Topic research, scripting, hooks, retention structure

- Master-prompt tutorials structure ideation as a funnel: explore 10 documentary niches, generate 10 video ideas per niche, then script the chosen idea and identify images per scene. The fetched Jacksons AI description lists exactly this sequence and names the master prompt as the guide for the whole process. (https://www.youtube.com/watch?v=1t-k-lTf8hs)
- The same pattern appears as a single "master prompt as director" system in the WilliamPrompts description: research, script, scene planning, consistent visuals, image generation, animation, voiceover, asset organisation, final edit — explicitly justified as the fix for "random AI images and disconnected clips." Tools listed there: ChatGPT (script/research/scenes), Google Flow (image + animation), Google AI Studio (voice), CapCut (final edit). Description fetch was truncated after the early chapters, so chapter-level detail beyond the tools list is not claimed. (https://www.youtube.com/watch?v=OXYT4v9UNwk)
- Full-automation claims go further: one fetched description (Mr Hassnain / Muse AI) claims topic selection, scriptwriting, voiceover, editing, thumbnail and YouTube upload in one automated pass. This is a description-level marketing claim, not independently verified behaviour. (https://www.youtube.com/watch?v=yyw9rhLAAVU)
- A Bengali-language Claude documentary tutorial's chapters (PiXelayout) include "Generating Fact-Checked Documentary Scripts," "Formatting Voiceover with Emotion & Pacing Tags," "Gathering Historical Images & Visual Assets," and a closing monetization-policy chapter — chapter titles only; the spoken advice was not accessible and is not summarised here. (https://www.youtube.com/watch?v=pX5-YJ8SdGY)
- Retention mechanics, stated explicitly in a fetched description (Money Tales, 82 s video): (1) cut every pause so the next word starts as the previous ends; (2) interrupt the pattern every 20 seconds — zoom, cutaway, new angle, big text; (3) re-hook at 25% / 50% / 75% by saying what is still coming. Low-channel-authority source; treat as a practitioner heuristic, not measured data. (https://www.youtube.com/watch?v=nZCEV3LMwLQ)
- A second retention description (Madhav Chopra) names J-cuts, L-cuts and jump cuts as a "retention rhythm," pattern interrupts inside long talking segments, a fast–slow–fast rhythm, and healthy "retention graphs"; it also claims one cut type still requires a human editor. Description-level claims only. (https://www.youtube.com/watch?v=6w0HE3uCkxc)
- **Contrast with ours:** `style-guide.md` prescribes the opposite pole — slow purposeful motion, cuts landing on sentence boundaries rather than music beats, silence before a reveal, and a 2–4 s quiet beat before the end card. The external heuristics are compatible with our chapter structure if "re-hook" is implemented as a chapter-end question (each chapter already asks and answers one question), but "cut every pause" conflicts with deliberate silence. This is an experiment candidate, not a rule to copy (see P0-4).

### 2. Voice / TTS choices (paid vs free/local, expressive control)

- ElevenLabs documentation: models "adapt to textual cues across 32 languages and multiple voice styles"; Eleven v4 Turbo / v3 Conversational support "audio tags for fine-grained control"; Multilingual v2 is called "most stable on long-form generations" with 29 supported languages, and the fetched list (English variants, Japanese, Chinese, German, Hindi, French, Korean, Portuguese, Italian, Spanish, Indonesian, Dutch, Turkish, Filipino, Polish, Swedish, Bulgarian, Romanian, Arabic, Czech, Greek, Finnish, Croatian, Malay, Slovak, Danish, Tamil, Ukrainian, Russian) **does not include Bengali**. Flash v2.5 adds Hungarian, Norwegian, Vietnamese — still no Bengali in the fetched lists. Eleven v4 is described as supporting 90+ languages, but the fetched page does not enumerate Bengali, so Bengali support on v4 is **unverified here** and would still require our ASR round-trip. (https://elevenlabs.io/docs/capabilities/text-to-speech)
- ElevenLabs pricing (fetched): Free 10k credits/mo; Starter $6/mo (30k, commercial licence); Creator $22/mo (121k credits, professional voice cloning); 1 credit per character for web TTS. Rough scale check (author's estimate, not a vendor claim): at ~750–850 spoken characters per minute, a 10-minute narration is roughly 8k characters, so Creator-tier credits cover on the order of a dozen 10-minute cuts before regenerations. Commercial use requires a paid plan; output is nondeterministic unless a seed is used; up to 2 free regenerations per identical generation. (https://elevenlabs.io/pricing)
- Free/local alternatives in automation stacks: ShortGPT's README lists EdgeTTS (free, 30+ languages) alongside ElevenLabs for voiceover synthesis. (https://github.com/RayVentura/ShortGPT) MoneyPrinterTurbo's README lists Edge TTS as free/no-API-key among many TTS providers, plus local Whisper-based subtitling. (https://github.com/harry0703/MoneyPrinterTurbo)
- Kokoro (used in the SpotLight free-automation tutorial description: script/scene generation, Kokoro TTS voiceover, Flow-connector visuals, stitched render): open-weight 82M-parameter TTS, Apache-2.0 weights, pip-installable. The fetched README's language examples cover American/British English, Spanish, French, Hindi, Italian, Japanese, Brazilian Portuguese and Mandarin — **no Bengali listed**. (https://github.com/hexgrad/kokoro ; https://www.youtube.com/watch?v=H2Dw0v4QbUw)
- **Contrast with ours:** `docs/voices.md` requires a one-sentence sample, independent ASR transcription, and a registry row before bulk synthesis, after a prior engine produced fluent-sounding but unintelligible Bengali. `docs/tts.md` documents our Speechify (`simba-3.5`) path with style-to-prosody mapping and tag stripping, plus manual conversion. No fetched external source suggests a Bengali voice that beats our verified `bn-BD-PradeepNeural` (edge-tts) without passing the same round-trip; the Bengali PiXelayout chapters list ElevenLabs voiceover generation, but the chapter title alone does not evidence Bengali quality. Keep Bengali on the verified voice; treat any English expressive-voice upgrade as a costed candidate evaluation (P1-8).

### 3. Visuals (stock archives, AI b-roll, motion graphics, illustration)

- Stock-API pipelines are the default in open-source automation: MoneyPrinterTurbo supports Pexels (free), Pixabay (free) and Coverr stock, local uploads, and a growing list of paid text-to-video providers (Seedance, Kling, Veo-family, MiniMax, Wan and others) with per-second pricing in sponsor text. ShortGPT sources footage via the Pexels API and images via Bing Image search. (https://github.com/harry0703/MoneyPrinterTurbo ; https://github.com/RayVentura/ShortGPT)
- Pexels API terms (fetched): content free to use within their licence, but API guidelines require a prominent link to Pexels and crediting photographers when possible; default rate limit 200 requests/hour and 20,000/month. That fits our `credits.md` model but is a different licence from the CC0/PD sources in `docs/sources.md`, and modern stock still fails our factual-match gate for historical plates. (https://www.pexels.com/api/documentation/)
- Generated-scene pipelines: WilliamPrompts lists Google Flow for image generation and animation (https://www.youtube.com/watch?v=OXYT4v9UNwk); Runway pricing (fetched) makes the cost concrete: Standard $12/mo (annual) = 625 credits ≈ 52 s of Gen-4.5 video or 104 s of Gen-4 Turbo; Pro $28/mo = 2,250 credits ≈ 187 s Gen-4.5 / 375 s Turbo; Max $76/mo = 9,500 credits. **Author's arithmetic from those vendor numbers:** a 10-minute episode with even 30% generated b-roll needs ~180 s ≈ 3.5 Standard months of Gen-4.5 credits (before discarded generations), i.e. one Pro month per episode roughly covers 180 s of Gen-4.5 with little slack. Regeneration waste is the maker's problem, not credited back. (https://runwayml.com/pricing)
- Descript bundles the alternatives: royalty-free stock library (unlimited search on Creator $24/mo), generate-video/image AI tools, dynamic captions, and text-based editing; transcription covers 25 languages (fetched list has **no Bengali**), caption translation covers 61 languages **including Bengali**, and audio dubbing covers 30 languages (**no Bengali**). (https://www.descript.com/pricing)
- **Contrast with ours:** `docs/assets.md` gates every asset on licence, watermark, factual match and resolution, prefers Met/Smithsonian/Rijksmuseum/LOC/Openverse/Wikimedia/Internet Archive, synthesises music beds with FFmpeg, and falls back to typography rather than a wrong image. `docs/thumbnails.md` already bans fake archival portraits ("Evoke, do not fabricate"). External stock/AI pipelines optimise for visual abundance; ours optimises for evidentiary correctness. The realistic middle path is Pexels only for generic, non-factual establishing material under a new `assets.md` row (P1-7), and generated b-roll only as a capped, clearly illustrative or disclosed pilot (P2-10).

### 4. Editing rhythm, pattern interrupts, captions

- The two retention descriptions above (cut pauses / interrupt every ~20 s / re-hook at quarters; J-L-jump-cut rhythm) are the concrete external heuristics fetched. Both are description-level practitioner claims. (https://www.youtube.com/watch?v=nZCEV3LMwLQ ; https://www.youtube.com/watch?v=6w0HE3uCkxc)
- Automation repos implement editing as code too, but a different code: ShortGPT uses MoviePy with an LLM-oriented "Editing Markup Language" broken into JSON blocks; MoneyPrinterTurbo uses a Python/FFmpeg pipeline with script, TTS, stock matching, subtitles and music assembled automatically, and supports custom content at each stage. (https://github.com/RayVentura/ShortGPT ; https://github.com/harry0703/MoneyPrinterTurbo)
- **Contrast with ours:** HyperFrames HTML with one paused GSAP timeline and VO-manifest timings (`PLAYBOOK.md` §5) is the most reproducible of these approaches — the edit is diffable text in git — but every pattern interrupt must be authored per scene. Our generated captions are currently hard-cut only, no entrance animation, tuned via layout constants (`docs/captions.md`), whereas Descript sells animated/dynamic word-highlighted captions. Caption motion is a testable P1 (shorts first), not a wholesale editor swap: `PLAYBOOK.md` §1 fixes HyperFrames as the only renderer.

### 5. Titles / thumbnails and CTR practice

- Official YouTube help, A/B test titles & thumbnails (full page fetched): up to 3 titles and/or thumbnails; winner decided by **watch-time share**, not CTR alone; test completes within ~2 weeks; desktop Studio only, advanced features required; **not available for Shorts**, scheduled lives or premieres (test after a premiere converts); changing title/thumbnail mid-test stops it; variants that are too similar run longer and often end "Performed Same" / "Inconclusive"; thumbnails below 1280×720 downscale **all** variants to 480p. (https://support.google.com/youtube/answer/16391400?hl=en)
- The official YouTube Creators video description states the same feature in one line: choose up to 3 titles/thumbnails to test with viewers to pick a winner, linking the help page above. (https://www.youtube.com/watch?v=jKRiib3Xzoo)
- A creator walkthrough's chapters (DecodingYT) cover result types (Winner / Preferred / None in that video's wording), test-completion factors, why watch time is the metric, and conflicting results — chapter titles only; note the official help page's result labels are Winner / Performed Same / Inconclusive, which should take precedence. (https://www.youtube.com/watch?v=4fxPjU7PhYY)
- Official custom-thumbnail help (full page fetched): recommended upload 3840×2160 for videos and 2160×3840 for Shorts (minimum width 640), JPG/PNG, 50 MB desktop limit for video thumbnails; 16:9 for video, 9:16 for Shorts. (https://support.google.com/youtube/answer/72431?hl=en)
- **Contrast with ours:** `docs/thumbnails.md` is a strong single-image system — story-specific prompt anatomy with palette hex values, no baked lettering, 3–5-word title added in edit, readable at 320 px (long-form) / 120 px (Short), alt text required, CI check on ratio/size/prompt. Gaps vs official practice: (a) master is 1280×720 (generate 1920, downscale) vs YouTube's 3840×2160 recommendation — safe for A/B only if the uploaded file is never below 1280 wide; (b) `thumbnail.md` holds one image/title, while A/B needs 3 variants each testing one variable; `docs/platform-specs.md` already requires 3–5 title options in metadata, so title variants partially exist as text. See P0-2.

### 6. Shorts repurposing

- YouTube's own Insider channel description (official): to turn Shorts reach into long-form growth, use the **Related Video link** feature in YouTube Studio, craft a high-converting call to action, and leverage the Shorts feed with vertical live streams. Only the description-level claims are cited here. (https://www.youtube.com/watch?v=ywYL5uuFBNc)
- A 2026-framed strategy video's chapters (Dave Jeltema) cover Shorts pros/cons, long-form pros/cons, "leverage is greater than views," a complementary approach, and "how to do Shorts well" — chapter titles only, no spoken content claimed. (https://www.youtube.com/watch?v=2eybwTBhkPE)
- Automation repos target Shorts first: ShortGPT's `ContentShortEngine` handles script-to-render including YouTube metadata for Shorts/TikTok; MoneyPrinterTurbo generates 9:16/16:9/1:1 and one-click publishes to TikTok/Instagram/YouTube Shorts with LLM-generated titles/tags. (https://github.com/RayVentura/ShortGPT ; https://github.com/harry0703/MoneyPrinterTurbo)
- **Contrast with ours:** our Short is authored, not clipped — cut from the long-form's strongest single idea, 150–225 words, hook in 0–3 s, payoff, and a loop ending (`PLAYBOOK.md` §2.6, `style-guide.md`). That is the higher-quality approach and avoids the reused-content risk below. The missing piece is purely connective: no Related Video link, end-card or CTA step exists in `docs/social.md` or the pipeline (searched: no matches for disclosure/Related Video in `docs/`). See P0-3.

### 7. Metadata / SEO / upload cadence

- Automation stacks generate metadata with the video: MoneyPrinterTurbo creates titles, copy and hashtags via LLM at publish time and can set YouTube visibility; ShortGPT's short engine includes YouTube metadata generation. (https://github.com/harry0703/MoneyPrinterTurbo ; https://github.com/RayVentura/ShortGPT)
- Official A/B help frames metadata quality as a watch-time problem, not a keyword problem: titles/thumbnails should help viewers understand the video so they do not click the wrong video. (https://support.google.com/youtube/answer/16391400?hl=en)
- **Contrast with ours:** `docs/platform-specs.md` requires a release package (3–5 title options, description with chapter timestamps, credits table, thumbnail, language/audience) and `docs/social.md` implements a fail-closed prepare step, dry-run upload plan, unlisted-by-default publishing, quota awareness (1,600 units/video insert + 50 thumbnail), and thumbnail-only retry without re-upload. Cadence (how often to publish) is not defined in `PLAYBOOK.md`, `style-guide.md` or `pipeline.md` — external automation content pushes daily volume, but nothing fetched from official pages endorses a cadence. Ours should stay WIP=1 quality-gated; if cadence pressure appears, it should be an explicit `retro.md` experiment, not drift.

### 8. Analytics feedback loops into next episodes

- Official Reach help (full page fetched) defines the loop's raw material: impressions, thumbnail CTR, average view duration, watch time, traffic sources (browse, suggested, search terms, playlists, end screens, Shorts, notifications), and the impressions→watch-time report. (https://support.google.com/youtube/answer/9314355?hl=en)
- The A/B help adds the decision rule: winner by watch-time share; no clear winner defaults to the first upload; early impressions skew to existing viewers, so results vary over time. (https://support.google.com/youtube/answer/16391400?hl=en)
- Retention-editing descriptions reference retention graphs and quarter-mark drop-offs as the feedback signal for recutting (see §1 sources).
- **Contrast with ours:** the pipeline ends at release (§8). `templates/retro.md` has an Experiments table (hypothesis/metric/threshold/expiry) but no audience fields, and the social-upload spec lists analytics/reporting as out of scope. `PLAYBOOK.md` evolves from `docs/lessons/` production evidence only. This is the single largest structural gap found. See P1-5.

### 9. Tooling stacks vs our HTML-programmatic approach

| Stack element | External common choice | This repo |
|---|---|---|
| Script | LLM master prompt (ChatGPT/Claude) | Agent-authored script gated by `research.md` traces |
| Voice | ElevenLabs / edge-tts / Kokoro / Speechify-class APIs | Verified edge-tts (Bengali) + manual/Speechify cue-sheet contract |
| Visuals | Pexels/Pixabay APIs, Google Flow, Runway, Descript stock | PD/CC archives + original graphics; FFmpeg-synthesised audio beds |
| Edit/render | CapCut/Premiere timeline, Descript text edit, MoviePy (ShortGPT), Python/FFmpeg (MoneyPrinterTurbo) | HyperFrames (HTML/GSAP), Bun-only, CI render, pinned CLI |
| Captions | Descript dynamic captions, Whisper-generated subtitles | Generated from VO timings, hard-cut v1, Bengali per-word |
| Publish | Auto-upload incl. cross-platform (MoneyPrinterTurbo) | Manual local `social upload-youtube`, unlisted first, no CI secrets |

Open-source automation repos are the closest architectural cousins (script → TTS → stock match → subtitles → music → render → publish), but both fetched repos optimise for template volume: ShortGPT is explicitly a Shorts/TikTok automation framework, and MoneyPrinterTurbo generates a finished short from a topic keyword. That template posture is precisely what YouTube's monetization policy now penalises (next section). Our stack differs less in kind than in gates: evidence, licence, QA and human approval are first-class stages, not post-hoc checks.

## What we already do well / what we lack / what to avoid

### Already do well (keep)

- Research traceability: "every claim traces to `research.md`; no orphan facts" (`PLAYBOOK.md` §2.5) and unknowns marked unknown. No fetched tutorial description describes an equivalent gate; the Bengali tutorial's "fact-checked scripts" is a chapter title only.
- Voice verification: ASR round-trip before trusting a voice/language (`voices.md`), learned from a real Bengali failure. External stacks assume the engine supports the language.
- Asset gates and credits: licence/watermark/factual-match/resolution gates, provenance in `credits.md`, typography fallback (`assets.md`). External stock pipelines (Pexels/Bing) do not apply a factual-match gate.
- Reproducible build + QA: git-versioned HTML compositions, `check` to 0 errors, snapshot/VLM review, FFprobe and −14 LUFS verification (`PLAYBOOK.md` §5–7). Timeline-editor stacks keep the edit in opaque project files.
- Thumbnail prompt discipline: no baked lettering, no fake archival likenesses, palette-matched, alt text, machine-checked ratio/size (`thumbnails.md`).
- Upload safety: unlisted-by-default, dry-run, quota accounting, thumbnail retry without re-upload (`social.md`).

### Lack (fix, prioritised below)

- No GenAI-disclosure decision anywhere in `docs/` (searched: no matches for disclos\*/GenAI/"altered content"). Official policy requires disclosure for realistic AI content; silence is not a neutral default.
- No A/B variant workflow for titles/thumbnails, and thumbnail master below YouTube's recommended upload size.
- No Shorts→long-form linking step (Related Video / CTA), despite publishing both formats from one episode.
- No analytics loop: no post-publish review stage, no audience metrics in `retro.md`, analytics explicitly out of scope in the social spec.
- No retention experiment design: pattern-interrupt density and quarter re-hooks are neither prescribed nor measured; caption motion is hard-cut v1.
- No publish cadence rule or experiment.

### Avoid (cost, copyright, ToS, quality risks)

- **Inauthentic / mass-produced monetization risk (official).** YouTube's channel monetization policies page (fetched in full): since 15 July 2025 the former "repetitious content" policy is named "inauthentic content"; channels must not be "mass-produced, generic, repetitive, or manipulative"; "AI-generated content made with generic or unoriginal templates giving the impression of mass production without adding the creator's original, authentic insights or perspective" is listed as violating; reviewers sample main theme, most-viewed and newest videos, watch-time share, metadata and the About section. Copying a shared master prompt verbatim, or rewording competitors' scripts, sits squarely in this risk zone. (https://support.google.com/youtube/answer/1311392?hl=en)
- **Unverified creator allegations — do not treat as fact.** One fetched video description (Romayroh) claims a Google system called S-CTS clusters ~16,000 channels/week, summarises channels with Gemini, auto-labels "AI slop" in ~74% of cases, and advises on evasion. **None of this is corroborated by the official monetization or disclosure pages fetched above**, which describe human/policy review in general terms. The actionable core (do not reuse identical prompts/templates; add original reporting) is already covered by the official policy text. (https://www.youtube.com/watch?v=m_KLkOb2bSQ)
- **Realistic GenAI disclosure (official).** Disclosure is required at upload for AI content that makes a real person appear to say/do things they did not, alters footage of a real event/place, or generates a realistic scene that did not occur. Minor/non-realistic uses (production assistance incl. AI-assisted thumbnails/titles/outlines, captions, voice repair, clearly animated content) do not require disclosure. Undisclosed realistic content risks manual labelling, removal, or YPP suspension; disclosed content alone does not limit audience or monetization eligibility. (https://support.google.com/youtube/answer/14328491?hl=en)
- **SynthID reality check (official).** YouTube's verify-ai tool checks only Google SynthID watermarks and C2PA Content Credentials; it is explicitly not a general AI detector, and third-party watermarks without valid credentials may be missed. AI labels can also be applied automatically from C2PA metadata or internal detection. Practical meaning: do not build a strategy on hiding provenance — disclose correctly and keep the research trail (which `PLAYBOOK.md` §9 already mandates for a public repo). (https://support.google.com/youtube/answer/18925258?hl=en)
- **Fake archival imagery (quality + policy).** Generated "archival" portraits/scenes of real events are realistic depictions of things that did not occur as shown — disclosure territory at minimum, misinformation risk at worst. Our `thumbnails.md` ban ("photograph an object, a document, a landscape, or a texture") should extend explicitly to in-video plates. Generated b-roll must be visibly illustrative/animation or disclosed.
- **Paid-stack cost creep.** Stacking ElevenLabs Creator ($22/mo), Descript Creator ($24/mo) and Runway Pro ($28/mo) is ~$74/mo before any LLM/Flow spend, for a pre-monetization channel whose current stack (edge-tts, PD assets, FFmpeg synthesis, CI render) is near-zero marginal cost. ElevenLabs commercial use also requires a paid plan, and its fetched v2/Flash lists exclude Bengali, so it cannot replace our Bengali voice regardless of spend. (https://elevenlabs.io/pricing ; https://www.descript.com/pricing ; https://runwayml.com/pricing)
- **Licence shortcuts in automation repos.** ShortGPT's Bing Image sourcing and any watermarked stock preview would fail our gates outright (`assets.md`: "inspect the pixels, not the filename"; `PLAYBOOK.md` §9.5 reject even visually perfect unclear media). Pexels is usable only with its link-back/photographer-credit guidelines and still must pass factual match. (https://github.com/RayVentura/ShortGPT ; https://www.pexels.com/api/documentation/)
- **Language-support assumptions.** Descript transcription (25 languages) and dubbing (30) exclude Bengali in the fetched lists; Kokoro's fetched examples exclude Bengali; ElevenLabs v2/Flash lists exclude Bengali. Caption *translation* into Bengali exists in Descript's 61-language list, which is translation of existing captions, not Bengali ASR/TTS. Do not adopt any of these for the Bengali cut without the `voices.md` round-trip. (https://www.descript.com/pricing ; https://github.com/hexgrad/kokoro ; https://elevenlabs.io/docs/capabilities/text-to-speech)

## Prioritized recommendations for the next episode

### P0 — before the next publish (small, policy/CTR-critical)

**P0-1. Add a GenAI-disclosure decision to the release checklist.**
Record per cut, in `episodes/<id>/credits.md` or `social/metadata.md`: (a) any realistic AI-generated/altered imagery or narration? (b) disclosure = Yes/No with the basis from the official examples (minor production assistance / non-realistic illustration / realistic depiction). Set the Studio "AI use" field accordingly at publish; file the decision in the episode. Wire it into `docs/pipeline.md` §8 and `docs/social.md` Rules, and add one line to `PLAYBOOK.md` §4 (visuals) or §9 (ethics) via the normal changelog process.
Evidence: https://support.google.com/youtube/answer/14328491?hl=en (full page) and https://support.google.com/youtube/answer/18925258?hl=en (full page).
Files: `docs/pipeline.md`, `docs/social.md`, `PLAYBOOK.md` §§4/9.

**P0-2. Prepare title/thumbnail A/B variants for the long-form cut (Shorts excluded by YouTube).**
Extend `thumbnail.md` with up to 3 variants (control + 2 challengers, each changing exactly one variable: subject crop, palette accent, or title wording — use the 3–5 title options already required by `docs/platform-specs.md` Metadata). Export uploads at ≥1920×1080, preferably 3840×2160 per YouTube's recommendation, so no variant is downscaled. Run the test in desktop Studio for the full ~2 weeks; judge by watch-time share (Winner / Performed Same / Inconclusive), not CTR. Record the outcome in the episode retro experiments table.
Evidence: https://support.google.com/youtube/answer/16391400?hl=en ; https://support.google.com/youtube/answer/72431?hl=en ; https://www.youtube.com/watch?v=jKRiib3Xzoo (description).
Files: `docs/thumbnails.md`, `docs/platform-specs.md` (Metadata), `templates/retro.md` (Experiments).

**P0-3. Link Short → long-form deliberately.**
Add to the Short's publish steps (`docs/social.md` checklist / `metadata.md` template): Related Video link to the long-form cut in Studio, plus one spoken/onscreen CTA at the payoff (not mid-story subscribe language, which `style-guide.md` already bans). The Short remains a complete idea with a loop ending; the link is metadata, not a trailer edit.
Evidence: https://www.youtube.com/watch?v=ywYL5uuFBNc (YouTube Insider description).
Files: `docs/social.md`, `docs/style-guide.md` (Short structure), `docs/pipeline.md` §8.

**P0-4. Run one retention experiment instead of debating style in the abstract.**
In the next script, add explicit re-hook lines at roughly 25% / 50% / 75% (chapter-end questions already sanctioned by `style-guide.md`) and log pattern-change type per scene in `shotlist.md` (new evidence visual / counter / map draw / silence). Do **not** adopt "cut every pause" wholesale — it conflicts with the sanctioned silence-before-reveal. Define the metric and threshold in `retro.md` Experiments now (e.g. average view duration and worst drop timestamps from the Reach/engagement reports), and review after publish (feeds P1-5).
Evidence: https://www.youtube.com/watch?v=nZCEV3LMwLQ ; https://www.youtube.com/watch?v=6w0HE3uCkxc (both description-level practitioner claims); https://support.google.com/youtube/answer/9314355?hl=en (metric definitions).
Files: `docs/style-guide.md`, `docs/pipeline.md` §4 (shot list), `templates/retro.md`.

### P1 — next 1–2 episodes (structural gaps)

**P1-5. Add a manual analytics retro stage (Stage 9: post-publish).**
After 48 h and after the A/B test closes (~14 days), record in a new `docs/lessons/<date>-analytics-<slug>.md` (per `PLAYBOOK.md` Changing-this-file): impressions, CTR, average view duration, largest retention drops with timestamps, traffic sources (search terms, suggested, Shorts→long-form, browse), A/B result, and the single change carried into the next `BRIEF.md`/script. Manual Studio export first — no analytics automation until two manual cycles prove the fields. Revisit the social spec's "analytics out of scope" line explicitly.
Evidence: https://support.google.com/youtube/answer/9314355?hl=en ; https://support.google.com/youtube/answer/16391400?hl=en.
Files: `docs/pipeline.md` (new §9), `PLAYBOOK.md` (Changelog path), `templates/retro.md`.

**P1-6. Test caption motion on Shorts only.**
Prototype word-by-word highlight/pop in the Shorts composition (Bengali per-word animation already required), keep snapshots in QA, and judge by retention/completion in the P1-5 retro. Long-form sentence captions stay unchanged until evidence exists.
Evidence: dynamic-caption practice on https://www.descript.com/pricing (feature listing; Bengali ASR/TTS gaps noted there do not affect our generated captions).
Files: `docs/captions.md`, `docs/style-guide.md` (Captions), `docs/qa.md` if referenced.

**P1-7. Add Pexels as a gated, supplementary source for generic b-roll only.**
New row in `docs/assets.md`/`docs/sources.md`: Pexels API, free licence, prominent link to Pexels and photographer credit where possible, 200 req/h default limit, still subject to all four gates. Restrict to non-factual establishing/generic material; historical plates remain PD/CC archives. Credits rows must carry the Pexels page URL and photographer.
Evidence: https://www.pexels.com/api/documentation/ (full page).
Files: `docs/assets.md`, `docs/sources.md`.

**P1-8. Costed English-voice candidate evaluation (Bengali unchanged).**
For a future English cut only, trial one expressive engine (e.g. ElevenLabs v3-class audio tags, per vendor docs) against the current verified path using the `voices.md` sample + ASR round-trip, and record cost per finished minute from the vendor pricing page before any adoption. Bengali stays on verified edge-tts until a candidate passes the same round-trip; fetched language lists do not evidence Bengali support for ElevenLabs v2/Flash or Kokoro.
Evidence: https://elevenlabs.io/docs/capabilities/text-to-speech ; https://elevenlabs.io/pricing ; https://github.com/hexgrad/kokoro.
Files: `docs/voices.md`, `docs/tts.md`, `brand/voices.md` (registry row only after verification).

### P2 — only as bounded pilots (cost/quality risk contained)

**P2-9. Optional external sandbox for clip mining, never a second renderer.**
If useful, use a timeline tool (e.g. Descript clips/captions) *outside* the repo to spot candidate Short moments, then re-author chosen moments natively in HyperFrames. No project files, exports-for-release, or credentials enter the repo; `PLAYBOOK.md` §1 (HyperFrames only) is unchanged.
Evidence: feature/pricing listing at https://www.descript.com/pricing.
Files: `PLAYBOOK.md` §1 (no change — boundary statement only if the operator wants it in writing).

**P2-10. Capped AI b-roll pilot for one scene.**
If a scene cannot be carried by evidence/typography, pilot generated motion for that single scene with a hard seconds budget computed from vendor credits, clearly illustrative (non-realistic) styling or a P0-1 disclosure = Yes, and a retro verdict on cost/quality/retention. Never generate fake archival footage of real events/people.
Evidence: credit math at https://runwayml.com/pricing ; disclosure boundary at https://support.google.com/youtube/answer/14328491?hl=en.
Files: `docs/assets.md` (fallback order), `PLAYBOOK.md` §4, `templates/retro.md` (Experiments).

**P2-11. Harvest extra Shorts from retention data, re-authored natively.**
After P1-5 exists, mine the top retention moments for 1–2 additional Shorts, each rebuilt as a complete-idea Short in HyperFrames (not an auto-clip crop). This keeps our quality gate while testing whether volume helps the funnel (P0-3 link on each).
Evidence: https://www.youtube.com/watch?v=ywYL5uuFBNc ; https://www.youtube.com/watch?v=2eybwTBhkPE (chapter titles only for the latter).
Files: `docs/pipeline.md` (Long-form vs short table), `docs/social.md`.

## Source list (26 sources: 12 YouTube videos, 14 docs/repos)

Access key: **Full page** = entire fetched page read. **Watch page (description)** = title/channel/duration/description/chapters fetched from the watch page; no transcript, audio or frames reviewed; claims limited to that text. **Partial** = fetch truncated where noted.

### YouTube videos (watch page — description/chapters only, no transcripts)

1. Jacksons AI — "I Made VIRAL Netflix Style Documentary Using Claude - FULL TUTORIAL" (1,242 s). https://www.youtube.com/watch?v=1t-k-lTf8hs — Watch page description. Niche→ideas→script→images workflow sequence.
2. WilliamPrompts — "I Made Viral AI Documentaries With ONE Master Prompt" (745 s). https://www.youtube.com/watch?v=OXYT4v9UNwk — Watch page description (fetch truncated in later chapters). Tools list: ChatGPT, Google Flow, Google AI Studio, CapCut.
3. SpotLight — "How I Automate Full Ai Documentaries (100% FREE)" (513 s). https://www.youtube.com/watch?v=H2Dw0v4QbUw — Watch page description + full chapters. Kokoro TTS, Flow connector, stitch/render steps.
4. PiXelayout — "How to Create Documentary Videos Using Claude AI | Complete Free Workflow Bangla Tutorial" (1,210 s). https://www.youtube.com/watch?v=pX5-YJ8SdGY — Watch page description + chapters. Chapter titles only for fact-checked scripts, ElevenLabs voiceover, monetization chapter.
5. Mr Hassnain 2.0 — "I Automated a Viral Documentary YouTube Channel with AI (100% FREE) | Muse AI Series Part 2" (2,140 s). https://www.youtube.com/watch?v=yyw9rhLAAVU — Watch page description. Full-automation claim, unverified.
6. Madhav Chopra — "YouTube Retention Editing: The 7 Cuts That Stop People Leaving" (570 s). https://www.youtube.com/watch?v=6w0HE3uCkxc — Watch page description. J/L/jump cuts, pattern interrupts, retention graphs (claims as stated).
7. Money Tales — "How to Edit a YouTube Video for Retention (Cut Every Pause)" (82 s). https://www.youtube.com/watch?v=nZCEV3LMwLQ — Watch page description. Explicit 3-step heuristic (cut pauses; interrupt ~20 s; re-hook at quarters). Low authority.
8. DecodingYT — "How to AB Test YouTube Thumbnails (& Get More Views)" (496 s). https://www.youtube.com/watch?v=4fxPjU7PhYY — Watch page description + chapters. Chapter titles only.
9. YouTube Creators — "A/B testing on YouTube" (253 s). https://www.youtube.com/watch?v=jKRiib3Xzoo — Watch page description (official channel). One-line feature description + links to official help.
10. YouTube Insider — "Growing long-form views with Shorts" (235 s). https://www.youtube.com/watch?v=ywYL5uuFBNc — Watch page description (official channel). Related Video link, CTA, vertical live streams.
11. Dave Jeltema — "Shorts vs Long Form: Which Actually Grows a Channel in 2026?" (891 s). https://www.youtube.com/watch?v=2eybwTBhkPE — Watch page description + chapters. Chapter titles only.
12. Romayroh — "How To Beat YouTube's NEW AI Rules in 2027 (For Faceless Channels)" (486 s). https://www.youtube.com/watch?v=m_KLkOb2bSQ — Watch page description (fetch truncated ~2,500 chars). S-CTS/cluster claims **unverified**; not corroborated by official pages #13–14 below.

Additional YouTube watch pages were fetched during discovery (Claude-Code documentary tutorials, Nick Bencino SynthID video, Nate Curtiss, Aprilynne Alter, Think Media, Viral Blueprint, E'Calm, DreamLife Edits, THE EDITOR GUY, Make Money Matt, Syrax, Lazy Creator PRO, Mikkel Lassalle/VidRush, Bengali thumbnail tutorial) but are **not cited** for any claim above because their fetched descriptions were thin, purely promotional, or duplicated better sources. No content was inferred from them.

### Official YouTube help (full pages fetched)

13. Disclosing use of GenAI content. https://support.google.com/youtube/answer/14328491?hl=en — Full page. Disclosure required vs exempt examples; penalties; automatic labels via C2PA/internal systems.
14. YouTube channel monetization policies. https://support.google.com/youtube/answer/1311392?hl=en — Full page. "Inauthentic content" rename (15 July 2025), generic/template/AI-mass-production prohibitions, reviewer sampling.
15. A/B test titles & thumbnails. https://support.google.com/youtube/answer/16391400?hl=en — Full page. 3 variants, watch-time-share winner, ~2 weeks, Shorts excluded, <720p downscale rule.
16. Add custom thumbnails on YouTube. https://support.google.com/youtube/answer/72431?hl=en — Full page. Recommended 3840×2160 / 2160×3840, minimums, formats, limits.
17. Understand your YouTube video reach. https://support.google.com/youtube/answer/9314355?hl=en — Full page. CTR, impressions→watch time, traffic sources incl. search terms and Shorts.
18. Check a YouTube video for AI using SynthID & C2PA Content Credentials. https://support.google.com/youtube/answer/18925258?hl=en — Full page. verify-ai tool scope and limits; not a general AI detector.

### Tool/vendor docs and pricing (full pages fetched)

19. ElevenLabs — Text to Speech capabilities. https://elevenlabs.io/docs/capabilities/text-to-speech — Full page. Model tiers, audio tags, fetched language lists (no Bengali in v2/Flash lists), commercial-use and regeneration terms.
20. ElevenLabs — Pricing. https://elevenlabs.io/pricing — Full page. $0/$6/$22/$99… tiers, credits, 1 credit/character web TTS.
21. Descript — Pricing. https://www.descript.com/pricing — Full page (long; key limits extracted). $16/$24/$50 tiers, 25-language transcription (no Bengali), 61-language caption translation (incl. Bengali), 30-language dubbing (no Bengali), clips/captions/stock features.
22. Runway — Pricing. https://runwayml.com/pricing — Full page. Credit costs per model (Gen-4.5 60 credits/5 s etc.), plan credit bundles used for the b-roll arithmetic.
23. Pexels — API documentation. https://www.pexels.com/api/documentation/ — Full page. Free use conditions, prominent-link and photographer-credit guidelines, 200 req/h · 20,000/mo default limits.

### GitHub repositories (full README/repo pages fetched)

24. MoneyPrinterTurbo (harry0703). https://github.com/harry0703/MoneyPrinterTurbo — Full page (main README primarily Chinese, English README linked). Topic→script→TTS→stock→subtitles→music→render→cross-platform publish pipeline; Edge TTS free; Pexels/Pixabay/Coverr support.
25. ShortGPT (RayVentura). https://github.com/RayVentura/ShortGPT — Full page. MoviePy editing framework, LLM editing language, ElevenLabs + EdgeTTS, Pexels/Bing sourcing, Shorts/long-form/translation engines.
26. Kokoro (hexgrad). https://github.com/hexgrad/kokoro — Full page. 82M open-weight TTS, Apache-2.0; fetched language examples exclude Bengali.

## Limitations

- No video transcripts, audio or frames were accessible; every YouTube claim above traces to a fetched description or chapter list. Retention percentages, income figures and automation feats in titles/descriptions are creator claims, not verified measurements.
- The integrated web-search tool returned zero results for all queries and Bing search returned locale spam, so discovery leaned on YouTube search pages and direct official-doc URLs; each cited URL was still fetched in full (or watch-page as noted) and exists as cited.
- Vendor pricing/credits are as fetched on 2026-12-15 and change frequently; re-check before budgeting. Bengali voice support for ElevenLabs v4 (90+ languages claimed there) was not enumerated on the fetched page and remains unverified.
- Creator claims about an "S-CTS" enforcement system and SynthID-driven demonetization appear in fetched descriptions but are **not** corroborated by the official YouTube pages fetched for this report; recommendations rely on the official policy text instead.
