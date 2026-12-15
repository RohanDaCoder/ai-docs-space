# Viewer hooks, audience attraction, and thumbnail/title design for click-through

- Date: 2026-12-15
- Branch context: `episode/2026-12-15-bun-aot`
- Scope: a fresh documentary-style tech/AI channel, long-form 16:9 (6–12 min) plus derived
  Shorts 9:16. Monetization is the goal; retention matters as much as CTR.
- Local constraints applied throughout: PLAYBOOK 0.5 section 4 (no baked lettering by default;
  operator-directed baked hook text allowed only with exact strings in the prompt and proofread
  before `status: ready`), `docs/thumbnails.md` readable-at sizes (long-form 320 px wide,
  Short 120 px wide), 1280x720 / 1080x1920 masters, no channel name baked into a thumbnail.
- Test cases: `episodes/2026-12-12-gta-6-30fps-city` and `episodes/2026-12-15-bun-aot`.

## Method and how to read the evidence

Three rounds were run. Round 1 was broad discovery (YouTube CTR factors, thumbnail design,
hook taxonomy). Round 2 was targeted verification: every number below was taken from a page,
paper abstract, or help document that was opened and read, not from a search snippet. Round 3
was counter-evidence (clickbait–retention trade-off, survivorship bias, mobile legibility,
Shorts-specific findings).

The built-in web-search tool returned no results for the Round 1 queries in this environment, so
discovery proceeded through the YouTube blog sitemap, publisher and DOI landing pages, and the
arXiv / Crossref / OpenAlex APIs, followed by direct fetches of each cited source. 32 distinct
sources are cited; the full table is in section 9.

Evidence tags used inline:

- **[OFFICIAL]** — YouTube/Google help, blog, or developer documentation. Authoritative for how
  the platform defines and uses a metric; still not a guarantee of an individual outcome.
- **[STUDY]** — peer-reviewed journal or conference paper. Transfer limits are stated.
- **[PREPRINT]** — arXiv/working paper, not yet peer-reviewed as fetched.
- **[VENDOR]** — vidIQ research or guide. Sample and method limits are stated every time.
- **[CASE]** — a named creator/channel case reported by YouTube. Survivorship applies.
- **[LOCAL]** — this repository's PLAYBOOK, thumbnail doc, episode scripts, or retro template.

## 1. Executive rules

Each rule is at most two lines. Tags show the strongest basis; section 9 gives the full citation.

1.optimise for watch time, not CTR alone: Studio A/B tests declare the winner by watch-time
   share, and Dynamic Thumbnails optimise for watch time [OFFICIAL S02, S07].
2. Make the thumbnail–title pair tell a user in one glance what the video is and why it matters;
   inaccurate titles cost watch time and discoverability [OFFICIAL S03].
3. Front-load the title: viewers may see only part of it, so the important words go first and
   branding/episode numbering goes last [OFFICIAL S03].
4. Design for the registered impression: it counts only when at least 50% of the thumbnail is
   visible for more than 1 second [OFFICIAL S06].
5. Expect a wide CTR range on a fresh channel: half of all channels/videos sit between 2% and
   10% impressions CTR, and new channels or videos under 100 views spread wider [OFFICIAL S04].
6. Do not swap thumbnails on small samples: check CTR only after substantial impressions, and
   treat small CTR changes as noise unless statistically significant [OFFICIAL S04].
7. Keep overlay text to the fewest words that carry one idea; in vidIQ's 500-breakout sample the
   median overlay among thumbnails with text was 5 words, and no text was the single most common
   pattern at 28% [VENDOR S29].
8. Prove legibility at repo sizes before ready: long-form readable at 320 px wide, Short at
   120 px wide, squint-tested [LOCAL `docs/thumbnails.md`].
9. A clear face is associated with bigger breakouts in vendor data (69% of 500, 75% of top 100,
   80% of top 50), but that sample is breakout-selected and does not prove causation [VENDOR S29;
   PREPRINT S14].
10. Faces help most when gaze points at the subject: in banner-ad eye-tracking, gaze toward the
    product raised looks at the product and purchase intention [STUDY S17; STUDY S18].
11. Treat the rule of thirds as a placement heuristic, not a CTR law: models reach only 0.67
    accuracy on expert-annotated rule-of-thirds images vs 0.84 on public datasets [STUDY S21].
12. Deliver the promise in the opening seconds: PLAYBOOK requires a hook in the first 3 s (Short)
    / 15 s (long-form), and YouTube's own creator case stresses delivering immediately and the
    best experience every second [LOCAL PLAYBOOK section 2; CASE S12].
13. On Shorts, win the first second, not the cover: the Shorts feed does not show the thumbnail,
    and a creator/product discussion puts the hook at 1 second [OFFICIAL S09; VENDOR S30].
14. Mismatch is penalised: high CTR with low average view duration is YouTube's stated clickbait
    signature, and curiosity can disappoint when satisfied [OFFICIAL S04; STUDY S19].
15. Copy the topic that worked, not the whole look: in one preprint's 56,419-video creator sample,
    36 image/speech/text measures explained at most 1.1% of within-channel view differences
    [PREPRINT S14].

## 2. How discovery actually works

### 2.1 Surfaces and what an "impression" is

YouTube's Reach documentation lists the traffic sources a creator must read separately, because
CTR is not comparable across them: **Browse features** (Home, subscriptions, Watch Later,
Trending/Explore), **Suggested videos** (next to or after a video, plus description links),
**YouTube search**, **Shorts** (the vertical viewing experience), **Channel pages**, playlists,
notifications, and external sources, among others [OFFICIAL S05].

A **registered thumbnail impression** is counted only if the thumbnail is shown for more than
1 second with at least 50% visible, on surfaces such as Search, the homepage (including autoplay
previews), feeds (subscriptions, trending, history, Watch Later), the "Up Next" rail, and
playlists; external embeds, e-mail/notifications, the mobile website, YouTube Kids/Music, and
in-player cards/end screens are not counted [OFFICIAL S06]. **Impressions CTR** is then how often
viewers watched after a counted impression; it is a subset of total views, so views ÷ impressions
will not reproduce it [OFFICIAL S04, S06].

### 2.2 Signals YouTube says it uses

YouTube's engineering account of its recommendation system (2021) names clicks, watchtime,
survey-rated "valued watchtime" (only 4–5-star ratings count), sharing, likes, and dislikes as
satisfaction signals, combined by learned models rather than a fixed formula [OFFICIAL S08].
Two historical platform-wide datapoints are given there: adding watchtime in 2012 produced an
immediate 20% drop in views (accepted deliberately to favour value over clicks), and demoting
salacious/tabloid content raised watchtime by 0.5% over 2.5 months [OFFICIAL S08]. The underlying
2016 system paper describes the same two-stage shape — deep candidate generation, then a separate
deep ranking model — without publishing current weights [STUDY S13].

For measurement, YouTube's own thumbnail guidance is surface-specific: for general audiences,
read **CTR on Home and Suggested in the first 24 hours on above-average-impression videos**; for
subscribers, read subscriptions-feed CTR in the first 24 h [OFFICIAL S03]. A fresh channel has
effectively no subscriber base, so the Home/Suggested read is the operative one, and the FAQ warns
that low-impression videos often show higher CTR and average view duration because their audience
is narrower and more loyal [OFFICIAL S04].

### 2.3 Cold-start implications for a new channel

- Recommendations, not subscriptions, are YouTube's stated primary discovery route: the system
  compares viewing habits across similar viewers and can surface a video to people who have never
  watched the channel (the tennis-viewer-shown-jazz example) [OFFICIAL S08].
- Do not read early CTR literally: new channels (less than a week old) and videos under 100 views
  show an even wider CTR range than the platform-wide 2–10% interquartile-style band [OFFICIAL S04].
- Channel-page impressions inflate CTR relative to Home: a video shown mostly on a channel page
  will tend to a higher rate, while heavy Home exposure naturally lowers it [OFFICIAL S04].
- Shorts and long-form are separate recommendation systems with cross-format understanding, and
  YouTube states it has **not** seen evidence that Shorts hurt long-form performance [OFFICIAL S11].
  A derived Short is therefore a discovery surface, not a cannibalisation risk to manage away.

## 3. Hooks: titles, thumbnail text, and openings

### 3.1 Title formulas: searchable vs intriguing

YouTube's help splits titles into **searchable** titles (state plainly what to expect, for viewers
arriving with intent) and **intriguing** titles (spark curiosity for viewers not searching a
specific topic), and advises choosing deliberately by audience, keeping titles accurate and
succinct, front-loading key words, and limiting ALL CAPS/emoji [OFFICIAL S03]. The same page
states the retention mechanism: an inaccurate title makes viewers stop watching, which can impact
discoverability [OFFICIAL S03]. That mechanism is consistent with the CTR FAQ's clickbait test —
high CTR, low average view duration, lower-than-expected impressions [OFFICIAL S04].

The curiosity mechanism behind "intriguing" titles is Loewenstein's account: curiosity is a form
of cognitively induced deprivation arising from a perceived gap in knowledge, notable for its
intensity, transience, impulsivity, and its tendency to disappoint when satisfied [STUDY S19].
Design consequence: the gap must be (a) legible at thumbnail size and (b) actually closable by the
video, preferably early. A gap the video never closes converts CTR into the low-AVD signature
YouTube penalises [OFFICIAL S04].

**Question headlines.** The strongest fetched experimental evidence is off-platform: two field
experiments found question headlines significantly more effective than declarative headlines for
generating readership, with self-referencing question headlines strongest, and effects varying by
topic; no CTR percentage is reported in the abstract [STUDY S22]. Transfer to YouTube titles is
plausible but unproven — use a question only when the video genuinely answers it (both test
episodes do), and expect topic dependence.

**Specificity and numbers.** No fetched controlled study isolates "a number in the title" as a
CTR cause on YouTube. The vendor breakout study's text counts (section 4.2) measure usage, not
causal effect [VENDOR S29]. Numbers in this channel's hooks are therefore justified as
*factual specificity* (the claim traces to `research.md`, per PLAYBOOK section 2), not as a proven
CTR lever. An exact figure also creates an accuracy obligation: if the figure is a preview/canary
result or a single test, the hook must not present it as the stable release (see Bun in section 6).

**Bracket/newness claims.** No fetched source supports "[NEW]", "(2026)", or bracket claims
raising CTR on YouTube. Any such claim is also a factual claim (the thing must actually be new)
under the accuracy rule [OFFICIAL S03]. Treat brackets as branding, placed last per the
front-loading rule [OFFICIAL S03], or omit them.

### 3.2 Thumbnail text vs title: complement, do not repeat

Official guidance presents title and thumbnail as a pair that together "create interest and tell a
story", with worked examples in the help page [OFFICIAL S03]. The only fetched academic treatment
is descriptive and tiny: a multimodal analysis of the 4 thumbnails of one podcast's most-viewed
videos found image and text jointly evoked a clear message in line with the content [STUDY S24].
That is evidence for *coherence* (thumbnail must not contradict the video), not for any CTR effect
of repetition vs complementarity.

The operative constraint is local and physical: at 320 px long-form / 120 px Short readable
widths [LOCAL], every repeated word spends the scarcest resource (legible glyphs). The
evidence-consistent default for this channel is therefore:

- **Thumbnail text = the stakes** (the number, the contrast, the object label).
- **Title = the topic + the question** (searchable nouns first).
- **Cover variant testing** (section 4.5) is the only fetched mechanism that can settle
  repetition vs complementarity for a specific video, because it measures watch-time share on
  real traffic [OFFICIAL S02, S07].

### 3.3 Long-form cold open

PLAYBOOK section 2 requires the first 3 s (Short) / 15 s (long-form) to carry a hook — a claim, a
contrast, a question, or a number [LOCAL]. YouTube's December 2026 creator case makes the same
point in outcome terms: deliver on expectations immediately, judge packaging and intro together,
and do not optimise a single stat such as CTR in isolation [CASE S12]. Practical reconciliation
for this channel: land the hook *claim* within the first 3 s of narration (both existing scripts
do), and complete the hook *setup* (the question the episode will answer) inside 15 s. The
PLAYBOOK retention experiment (re-hooks at roughly 25% / 50% / 75%) is the in-video counterpart
and should be logged against average-view-duration drops in the retro [LOCAL PLAYBOOK section 2
rule 7; `templates/retro.md`].

### 3.4 Shorts: first 1–2 seconds and the loop

YouTube's Shorts product lead and a successful Shorts creator put the hook at one second:
shock, intrigue, satisfy [OFFICIAL S09]. No fetched source quantifies a loop/replay mechanic
(share of views from looping, or an end-matches-start effect size). The defensible production
rule, labelled as inference rather than evidence, is: the final beat must visually rhyme with the
first frame so a replay feels seamless, and no essential information may live only in the last
second. Treat any claimed "loop bonus" percentage from creators as folklore until a platform
source appears (section 8).

## 4. Thumbnail design system

### 4.1 Subject: faces vs objects

**Vendor breakout data (handle with care).** vidIQ coded 500 breakout thumbnails across 30 niches
(June 2026 window; channels ≥10,000 subscribers, ≥50,000 views, long-form ≥2 min; breakout =
views far above the channel's own average, sample cutoff at 18× channel-typical views, median
breakout score 50). A human face appears in 69% of all 500, 75% of the top 100, and 80% of the
top 50; the recurring top-50 composition is a face filling roughly a third of the frame. Only
about 5% used an exaggerated expression. vidIQ itself states the study shows what breakouts have
in common, not that copying a trait causes a breakout [VENDOR S29].

**Counter-evidence.** A 2026 preprint following creators from their first upload (3,728
thumbnails, 385 hours of speech, complete histories for 56,419 videos) found 36 measures of
image, speech, and text explain at most 1.1% of within-channel view differences, that practice
without a hit adds nothing, and that copying a hit's *look* adds nothing measurable while copying
its *topic* pays [PREPRINT S14]. Reconciliation: faces may be a *marker* of breakout packaging,
but topic–audience fit dominates. For a faceless documentary channel, the object-led equivalent
is one large, legible evidence object (the vendor study explicitly notes object-led thumbnails
work when the subject is the star, common in DIY/food/product niches) [VENDOR S29].

**Experimental face/gaze evidence (adjacent domains).** In a print-ad eye-tracking study, face
presence plus gaze directed at the product (vs no face / gaze at viewer) strongly influenced
attention, memorisation, ad/brand evaluation, and purchase intention [STUDY S18]. In banner ads,
faces (animated > static) captured attention, and gaze toward the product increased looks at the
product and later purchase intention [STUDY S17]. Transfer rule for this channel: if a
character's face is used (GTA protagonists), it should gaze at the evidence object/number, not
at the camera; a camera-gazing decorative face is the weakest variant in both studies. This
channel must never generate a fake likeness of a real person (PLAYBOOK section 4 rule 9) [LOCAL].

### 4.2 Text: count, size, contrast, reading distance

- **Count.** Vendor usage: 72% of breakouts used overlay text; median 5 words *among those with
  text*; no text 28% (most common single pattern), 1–3 words 24%, then 84 thumbnails at 4–5
  words, 63 at 6–7, 34 at 8–9. vidIQ explicitly warns this measures usage, not causation
  [VENDOR S29]. Local default (3–5 word title, `docs/thumbnails.md`) [LOCAL] sits inside the
  observed range; 6+ words needs a legibility proof at 320/120 px or it should be cut.
- **Scanning, not reading.** NNGroup's classic web study found 79% of test users always scanned
  new pages and only 16% read word-by-word; measured usability rose 58% for a concise version,
  47% for scannable formatting, and 124% combined [STUDY S28]. A thumbnail is scanned in the
  same spirit: one idea, objective wording, no promotional padding.
- **Legibility basics.** NNGroup's legibility guidance: reasonably large type, high contrast
  between characters and background, a plain rather than busy/textured background behind text,
  and a clean typeface (strangely shaped/display fonts reduce legibility) [STUDY S27]. This is
  exactly the current covers' quiet-dark-left / top-zone-on-near-black construction [LOCAL].
- **Small-screen evidence.** An iPad experiment (220 university students, 11 groups) found a sans
  serif more readable than a serif at small sizes but no significant difference at bigger sizes,
  two-column text hardest to read, and ≥79 characters per row legible; the ≥79 figure is for body
  text and does not transfer numerically to a 2–5-word overlay [STUDY S25]. A systematic review
  for older adults found larger sizes preferred but a critical size beyond which readability
  declines, and recommends measuring font size as visual angle [STUDY S26]. Practical translation:
  size text for the *smallest* display (120 px Short shelf), then check it does not overflow or
  crowd the secondary line.
- **Resolution floor.** Upload the largest master available: YouTube recommends 3840x2160
  (video) / 2160x3840 (Shorts), minimum 640 px wide (video) / 640 px tall (Shorts), and for
  A/B tests any variant below 1280x720 downscales **all** variants to 480p [OFFICIAL S01, S02].
  The repo's 1280x720 / 1080x1920 masters clear the A/B floor but are below the recommended top
  size; exporting a 1920-wide (preferably larger) upload master is a no-regret change
  [LOCAL `docs/thumbnails.md`].

### 4.3 Composition: thirds, salience, and pre-attentive capture

YouTube's tips page suggests the rule of thirds for interesting images and warns against overly
complex design [OFFICIAL S03]. Verification weakens it as a law: a 2021 IEEE MMSP study training
17 pretrained networks found best rule-of-thirds classification accuracy of about 0.84 on public
datasets but only 0.67 against a newly expert-annotated set of ~1,100 images (simplicity: 0.94
public, 0.79 expert) [STUDY S21]. Experts themselves do not reliably agree on thirds. Keep the
existing asymmetric layout (quiet text side, subject right / lower third) [LOCAL] as a *hierarchy*
device, not because thirds are proven to raise CTR.

The stronger mechanism is pre-attentive salience. Guided Search 6.0 holds that attention is
guided by five sources of preattentive information (top-down and bottom-up feature guidance,
prior history/priming, reward, and scene syntax/semantics) combined into a priority map, with
selective attention deployed roughly 20 times per second and biased toward fixation-proximate
items [STUDY S20]. For a feed thumbnail this supports: one dominant bottom-up pop (the evidence
object/number), a semantic anchor the viewer already knows (game logo, terminal/chip), and no
second competing pop. It also predicts the failure mode of busy covers: every additional saturated
element is a competing priority-map peak.

### 4.4 Colour and contrast: evidence vs folklore

- "Always use bright/high contrast" is **not** supported as a breakout law: in vidIQ's sample,
  high contrast appeared in 56% of all breakouts, 50% of the top 100, and 46% of the top 50 —
  flat to *declining* as breakout size rises — while face-or-high-contrast combined was 89% / 88%
  / 92% [VENDOR S29].
- Contrast **for text legibility** is supported (plain background, high character/background
  contrast) [STUDY S27], which is a different claim from "saturated palette wins clicks".
- Vendor folklore to reject unless a primary source is produced: a vidIQ CTR guide asserts
  eye-tracking shows viewers fixate the thumbnail "roughly twice as long as the title" and that
  style consistency can boost clicks "by up to 38%", without a cited primary study in the fetched
  text [VENDOR S31]. Do not propagate either number.
- Brand-consistent palette (botanical-green/lime long-form; near-black/signal-red Shorts) is a
  recognition asset, not a CTR claim. Its fetched justification is narrower: 90% of YouTube's
  best-performing videos have custom thumbnails [OFFICIAL S03] — custom, not colourful.

### 4.5 Curiosity-gap ethics and the mismatch penalty

YouTube's CTR FAQ defines the operational clickbait signature — high CTR with low average view
duration and lower-than-expected impressions — and warns clickbait tends to be recommended less
because average view duration signals low interest [OFFICIAL S04]. The help tips page adds the
mechanism: inaccurate titles make viewers stop watching, impacting discoverability [OFFICIAL S03].
Misleading thumbnails are also now a measurable moderation category: a 2025 preprint's dataset of
2,843 videos from eight countries contains 1,359 labelled misleading-thumbnail videos (47.8% by
calculation from the stated counts) collectively above 7.6 billion views; its contribution is
detection (best reported accuracy 93.8%), not an instruction that misleading packaging works
[PREPRINT S15]. Channel rule: every hook string must be closable from `research.md` within the
cold open, and any qualifier in the research (sample, test, canary/preview, vendor claim) must
survive into the title/thumbnail or a linked description note.

### 4.6 A/B testing: Test & Compare and Dynamic Thumbnails

**Test & Compare (A/B).** Desktop Studio only; up to 3 titles/thumbnails; test title only,
thumbnail only, or paired title+thumbnail; the variant with the highest **watch-time share**
wins (Winner / Performed Same / Inconclusive — if inconclusive, the first uploaded variant
ships); a small control group sees only the default and is excluded from calculations; expected
duration is a few days up to **2 weeks**; changing a title/thumbnail mid-test stops the test;
variants that are too similar run longer; Shorts, scheduled lives, premieres (until converted),
kids', private, and age-restricted videos are excluded/ineligible [OFFICIAL S02]. YouTube
explicitly warns that third-party sequential tools often crown a different winner because they
optimise CTR, sequentially, instead of concurrent watch-time share [OFFICIAL S02].

**Dynamic Thumbnails.** Upload 2–3 thumbnails with optional paired titles; instead of picking one
winner, the system continuously shows each viewer the option estimated to maximise their watch
time, including by audience segment; it runs until stopped and cannot run simultaneously with an
A/B test on the same video; long-form (public/unlisted) and past live streams are supported,
Shorts are not [OFFICIAL S07]. The creator case adds the segment logic in plain terms — e.g. face
vs no-face may suit clickers vs non-clickers differently — and the holistic warning to judge
thumbnail + title + intro together [CASE S12]. Critical fresh-channel limit: Dynamic watch-time
results are not displayed until at least **24 hours or 30,000 impressions**, though optimisation
starts immediately [OFFICIAL S07]. A new channel should expect "Inconclusive/no reliable read"
to be the default outcome of either tool until impressions exist; that is a sample-size statement,
not a packaging verdict [OFFICIAL S02, S04].

**Iteration after publish.** Official tips recommend experimenting with updating older thumbnails
to appeal to new viewers [OFFICIAL S03]. Two caveats are fetched, though: do not decide on CTR
without substantial impressions, and do not test several thumbnails/titles sequentially on the
same video because CTR differences may reflect traffic-source shifts rather than packaging
[OFFICIAL S04]. A manual swap is therefore an uncontrolled before/after observation: log the date,
surface mix, and impression counts so the retro does not over-claim (section 7).

## 5. Shorts thumbnails and covers

**Where the cover appears.** It does not appear in the Shorts feed/swipe player. YouTube's own
Shorts discussion agrees thumbnails are less crucial for feed discovery (one creator's personal
figure was that 99.9% of her views came from the feed — a single-channel claim, not a platform
statistic) while remaining valuable for channel-page presentation and branding [OFFICIAL S09].
The placements where a Shorts cover does work are the channel Shorts tab/grid, the Shorts shelf,
search results, the subscriptions feed, and homepage rails [VENDOR S30]. Official specs: 9:16
recommended for Shorts, up to 2160x3840, minimum height 640 px [OFFICIAL S01].

**Eligibility and rollout.** YouTube's July 2026 announcement introduces fully custom Shorts
thumbnails for YouTube Partner Program creators first, expanding over time, alongside frame
selection [OFFICIAL S10]. The help page already documents uploading a custom Short thumbnail
(9:16 recommended) [OFFICIAL S01], and vidIQ's June 2026 guide describes desktop upload rolling
out broadly during 2025 with mobile still expanding, plus the legacy workaround of baking a
designed frame into the video and selecting it [VENDOR S30]. For a non-monetised fresh channel,
verify availability in Studio at publish time; the frame-selection and baked-first-frame fallbacks
keep the workflow unblocked either way.

**Safe zone.** No fetched official safe-zone pixel map exists. The usable vendor budget is:
keep focal point, faces, text, and logos inside a central ~900x1160 px window on the 1080x1920
canvas — about 380 px top, 380 px bottom, 120 px right, 60 px left reserved for platform UI
[VENDOR S30]. Reconciliation with the repo's current Shorts construction (quiet top zone for text,
subject in lower third [LOCAL]): text placed in the top 40% will sit partly under top UI on
shelf/channel placements, and a lower-third subject can fall into the bottom UI band. Move
*cover* hook text and the focal object into the central window; on-screen text in the first
seconds of the video itself is a separate concern, since the cover is not what feed viewers see.

**Testing.** Test & Compare and Dynamic Thumbnails both exclude Shorts [OFFICIAL S02, S07;
VENDOR S30]. Do not publish duplicate Shorts to fake an A/B test; vidIQ warns this splits
audience/data [VENDOR S30], consistent with YouTube's sequential-testing warning [OFFICIAL S04].

## 6. Application to this channel's two episodes

A discrepancy is recorded first, per evidence-over-brief: the commissioning brief describes the
GTA hook as "32.5 million copies… 30fps", but the on-disk long-form prompt specifies
"$3.79 BILLION" / "30 FPS?" (`episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/thumbnail.md`),
and the script uses both figures (32.5M pre-release copies; $3.79B day-one retail)
[LOCAL scripts]. Verdicts below evaluate the on-disk covers and treat "32.5M" as a challenger
variant. Word counts below are token counts of the hook strings as written.

### 6.1 GTA 6 — "$3.79 BILLION" / "30 FPS?" (controller right; logo + protagonists behind)

**Keep.**

- The numeric contrast pair mirrors the cold-open visual grammar exactly (3.79B vs 30 with a rule
  between) [LOCAL script], so thumbnail → first frame is continuous (PLAYBOOK "match the film")
  [LOCAL].
- One evidence object (matte-black controller, foreground right) plus a quiet dark left for text
  satisfies the one-subject and plain-background legibility rules [LOCAL; STUDY S27].
- Total hook text is 4 tokens ("$3.79 BILLION" / "30 FPS?"), inside the 3–5-word local budget
  [LOCAL] and vendor-observed range [VENDOR S29].

**Change / test.**

1. The medium "$3.79 BILLION" line is the legibility risk at 320 px. Proof it at 320 px wide
   before `status: ready`; if the decimal or BILLI ON reads poorly, enlarge line 1 and shrink
   "30 FPS?" one step — do not add words. (Threshold is the local readable-at rule [LOCAL];
   no fetched source sets an exact point size for thumbnails.)
2. Test a challenger that swaps the money line for the brief's concept: "32.5M" (pre-release
   copies) over "30 FPS?". It is shorter/more legible, but drops the dollar-stakes claim; this is
   precisely a one-variable Test & Compare question (thumbnail only) judged by watch-time share
   [OFFICIAL S02]. Expect Inconclusive until impression volume exists [OFFICIAL S02, S04].
3. The background protagonists + logo (from operator references, not invented [LOCAL]) are a
   second focal mass. If the controller does not dominate at shelf size, crop the protagonists
   to edge silhouettes or remove them in variant B. Any face should gaze toward the controller/
   number, per the gaze studies, not at camera [STUDY S17, S18]. Picker note: a recognisable
   game logo is a semantic anchor (GS6 scene semantics [STUDY S20]); a small invented-looking
   face is a competing pop and a likeness risk — the reference-supplied route is the only
   acceptable one here [LOCAL PLAYBOOK section 4 rules 9–10].
4. Upload master: export at least 1920 px wide for the A/B floor headroom (1280 clears it, but
   any sub-720p variant would downscale all variants to 480p) [OFFICIAL S02].

**Title options (long-form).** Thumbnail carries no searchable "GTA 6" text except the logo
artwork, so the title must supply it [LOCAL prompt; OFFICIAL S03 front-loading].

1. **"GTA 6 Made $3.79 Billion in a Day — Then Locked to 30 FPS"** — searchable nouns first,
   both hook numbers, declarative promise the cold open pays off in 25 s [LOCAL script].
   Recommended default for browse/suggested.
2. **"Why GTA 6's $3.79 Billion Launch Runs at 30 FPS"** — question form (see section 3.1;
   off-platform field evidence [STUDY S22], transfer unproven). Use as the paired-title A/B
   challenger, not both changes at once.
3. **"GTA 6: The 30fps City — Where the Frame Budget Goes"** — the episode's on-disk title
   [LOCAL]; most intriguing, weakest search front-load. Keep for channel/playlist contexts.

**Pre-publish checklist (GTA long-form).** Baked-text exception invoked by operator with exact
strings "$3.79 BILLION" / "30 FPS?" [LOCAL]; proofread at 100% and at 320 px; no channel name;
alt text present; GTA reference artwork credited/licensed in `credits.md` [LOCAL]; `status: ready`
only after proofread; A/B variants (if any) differ in exactly one variable and are uploaded
≥1280x720 (prefer ≥1920 wide) [OFFICIAL S02]; judge at ~2 weeks by watch-time share, record in
retro [LOCAL `templates/retro.md`].

**GTA Short.** The cover reuses the same hook in the top zone with the controller in the lower
third [LOCAL]. Move cover text/object into the central ~900x1160 safe window (section 5)
[VENDOR S30] — the current top-zone/lower-third placement is optimised for the feed player,
which is the one surface that never shows the cover [OFFICIAL S09]. The Short's first-8-seconds
VO already states both numbers [LOCAL script]; keep the numbers on screen in the first second
for the swipe decision [OFFICIAL S09].

### 6.2 Bun AOT — "COMPILED ONCE." / "NO JIT WARM-UP." (terminal + hex chip right)

**Keep.**

- The object pair is the episode's evidence metaphor (glowing terminal + chip with flat waveform)
  on a quiet dark left [LOCAL prompt; STUDY S27 plain-background rule].
- The promise is closed in the cold open with a sourced measurement (Claude Code welcome screen
  0.34 s → 0.16 s in independent Linux testing, per the script) [LOCAL script] — the
  curiosity-gap honesty condition in section 4.5 is satisfiable here if qualifiers travel with
  the claim (below).

**Change / test.**

1. **Title ↔ thumbnail redundancy.** The on-disk title is the hook text verbatim ("COMPILED ONCE.
   NO JIT WARM-UP.") [LOCAL thumbnail.md]. Five tokens (COMPILED ONCE / NO JIT WARM-UP) are spent
   twice. Per section 3.2, make the title carry the searchable topic and let the thumbnail carry
   the stakes; test as a paired variant only if impression volume ever supports a read
   [OFFICIAL S02, S04].
2. **Jargon gating.** "JIT WARM-UP" is precise for developers and opaque to everyone else. That
   is a legitimate niche choice for long-form browse to a developer audience, but the Short cover
   ("NO JIT." / "NO WARM-UP.") drops even the Bun/Claude context [LOCAL]. For the Short cover,
   prefer an identifier-bearing variant (see titles) inside the safe window [VENDOR S30].
3. **Measured-proof challenger.** The script's strongest numeric hook is not currently on the
   cover. Variant B: enormous "0.34s → 0.16s" with "COMPILED ONCE" small — one variable changed
   (the number line), watch-time judged [OFFICIAL S02]. Accuracy gate: the script scopes this to
   an independent Linux test and scopes AOT itself to experimental canary/preview builds, not a
   stable release [LOCAL script]. The thumbnail/title must not imply a stable-release or
   universal speedup; carry "canary/preview" in the title or the first description lines.
4. **Object size.** If the chip/terminal do not read as one subject at 320 px, enlarge the chip
   toward the vendor-observed ~third-of-frame subject scale [VENDOR S29] and simplify the
   terminal to light streaks only (already specified [LOCAL]).

**Title options (long-form).**

1. **"Bun Compiles Once at Build Time — No JIT Warm-Up"** — searchable (Bun, build time), states
   the mechanism honestly, complements rather than repeats the thumbnail. Recommended default.
2. **"Compile Once, Launch Instantly: Bun AOT Explained"** — the script's own H1 [LOCAL]; broader
   verb-first framing, weaker front-loaded brand. Good paired-title challenger.
3. **"Why Claude Code Rewrote Its Compiler, Not Itself"** — the Short's hook [LOCAL short
   script]; most intriguing, rides Claude Code search interest, but the long-form must then
   deliver the Claude Code evidence early (it does, in Stakes [LOCAL script]). Accuracy note:
   Anthropic's move is described in the script as a December preview to AOT binaries — "rewrote"
   must not overstate a preview-stage change [LOCAL script; OFFICIAL S03 accuracy rule].

**Pre-publish checklist (Bun long-form).** Same baked-text/proofread/no-channel-name gates as
GTA [LOCAL PLAYBOOK section 4]; `status: draft` on disk means the proofread gate is still open
[LOCAL thumbnail.md] — do not set `ready` from the prompt alone; alt text present; qualifier
check (experimental/canary-preview; 0.34→0.16s attributed to the named independent Linux test)
in title/description/first on-screen line; readable-at 320 px proof for both hook lines;
Short cover identifier + safe-window check [VENDOR S30].

## 7. Measurement plan

### 7.1 Metrics by surface

| Surface / question | Metric (official definition) | When to read it |
|---|---|---|
| Discovery quality (long-form) | Impressions CTR on Home + Suggested, on above-average-impression videos [OFFICIAL S03] | First 24 h for the early read; re-read at 7 d and 28 d |
| Packaging winner | Watch-time share (Winner / Performed Same / Inconclusive) [OFFICIAL S02]; Dynamic "Watch Time gain" [OFFICIAL S07] | A/B: up to 2 weeks. Dynamic: no reliable display before 24 h **or** 30,000 impressions [OFFICIAL S07] |
| Promise kept | Average view duration + biggest drop timestamps [OFFICIAL S05; LOCAL retro] | 24 h, 7 d; compare drops to cold-open and 25/50/75% re-hook points [LOCAL] |
| Clickbait signature | High CTR + low AVD + low impressions [OFFICIAL S04] | Any checkpoint; triggers hook-accuracy review, not a CTR celebration |
| Shorts feed performance | "Stayed to watch" (% past the initial seconds) + feed views [OFFICIAL S05] | 24 h, 7 d — the cover is not the feed variable [OFFICIAL S09] |
| Shorts cover performance | Channel-page / search / shelf CTR where reported; channel-page traffic share [OFFICIAL S05] | 7–28 d; older Shorts disproportionately surface via non-feed placements [VENDOR S30] |
| Audience building | Returning vs new viewers in the Audience tab [OFFICIAL S32] | 28 d rolling; a fresh channel should read trend, not level |

### 7.2 Minimum sample before deciding

- **A/B test:** let it run its course (up to 2 weeks); do not stop early on a CTR peek, and do
  not change title/thumbnail mid-test (that stops the test) [OFFICIAL S02].
- **Dynamic Thumbnails:** expect no reliable watch-time read before 24 h or 30,000 impressions
  [OFFICIAL S07]. Below that, the tool is optimising blind — acceptable, but not evidence.
- **Manual CTR swaps:** YouTube gives no numeric impression threshold in the fetched sources —
  only "substantial number of impressions", avoid deciding immediately after upload, and require
  statistical significance before acting on small changes [OFFICIAL S04]. This dossier therefore
  sets **no invented numeric threshold**; the channel rule is: no manual swap inside the first
  24 h, and any swap after that must log impressions/surface mix so the retro can judge whether
  the change or the traffic mix moved.
- **Sequential swaps** confound packaging with traffic-source/audience drift [OFFICIAL S04, S02].
  Prefer one concurrent Test & Compare over a sequence of manual swaps when volume allows.

### 7.3 Experiment log (compatible with `templates/retro.md`)

The retro already has an Experiments table (Hypothesis | Metric | Threshold | Expiry) and an
Audience results table (Impressions, CTR, Avg. view duration, Biggest drop timestamps, A/B
outcome) to be filled ~2 weeks post-publish [LOCAL `templates/retro.md`]. Extend it with one
row per variant, no new file needed:

| Date | Episode/cut | Surface | Variant (one variable) | Impressions | CTR (surface) | Watch-time share / gain | AVD | Decision |
|---|---|---|---|---|---|---|---|---|

Rules for the log: one variable per row-pair (subject crop, accent, wording, or paired
title+thumbnail) [LOCAL `docs/thumbnails.md`; OFFICIAL S02]; record the exact hook strings;
record "Inconclusive — insufficient impressions" as a valid result instead of picking the
prettier cover [OFFICIAL S02]; close the row at the A/B expiry or the 28-day read, whichever
the hypothesis named.

## 8. Limitations and open questions

1. **Vendor breakout studies are survivorship-selected by construction.** vidIQ's 500 are
   breakouts (≥18× channel-typical views at the cutoff), channels ≥10,000 subscribers with
   ≥50,000-view videos [VENDOR S29]. Face/text/contrast *usage* among winners cannot identify
   what *caused* winning, and vidIQ says so. Treat every percentage in section 4.1–4.2 as
   prevalence, not effect size.
2. **The strongest counter-study is a preprint on vloggers.** Tariq (2026) follows channels from
   first upload — including failures most creator statistics miss — and finds image/speech/text
   measures explain ≤1.1% of within-channel view variance and look-copying pays nothing
   [PREPRINT S14]. Its sample (vloggers, complete-history channels) may not transfer to
   faceless documentary tech/AI, and it is not peer-reviewed as fetched. It nonetheless blocks
   any confident "thumbnail traits drive views" claim for this channel.
3. **Adjacent-domain transfer.** Face/gaze results come from print and banner advertising
   [STUDY S17, S18]; question-headline results from computer-mediated communication field
   experiments [STUDY S22]; legibility results from desktop web (1997) [STUDY S28], iPads
   [STUDY S25], and older-adult mobile reading [STUDY S26]. Directions transfer plausibly;
   effect sizes do not.
4. **Platform documentation is prescriptive where it should be mechanical.** YouTube states the
   2–10% CTR band and warns against small-sample decisions, but publishes no impressions
   threshold for manual decisions [OFFICIAL S04]; no official Shorts safe-zone pixel map was
   fetched (the 900x1160 budget is vendor guidance [VENDOR S30]); Shorts custom-thumbnail
   eligibility is described as YPP-first/expanding [OFFICIAL S10] against generic help
   instructions [OFFICIAL S01] — verify per channel at publish time; Dynamic segment criteria
   are described only at case level [CASE S12, OFFICIAL S07].
5. **Folklore retained only as labelled folklore.** "Hook in the first 1–2 seconds" for Shorts
   rests on a product-lead/creator discussion, not a measured retention curve [OFFICIAL S09].
   Loop/replay effects, word-count optima, colour superstitions, and bracket/newness claims have
   no fetched controlled support on YouTube; vidIQ's "thumbnail fixated ~2× the title" and
   "up to 38%" consistency claims appear without a primary citation in the fetched guide
   [VENDOR S31]. The rule-of-thirds CTR claim fails verification at expert level (0.67 accuracy)
   [STUDY S21] even though YouTube's tips page recommends it as a composition aid [OFFICIAL S03].
6. **Case evidence is n=1 at extreme scale.** The MrBeast/Dynamic discussion [CASE S12] and the
   99.9%-from-feed figure [OFFICIAL S09] describe the largest channels on the platform. They
   support *mechanisms* (concurrent testing, watch-time judgement, holistic packaging) and
   nothing about base rates for a zero-subscriber channel.
7. **Arithmetic derived here, not quoted:** 1,359/2,843 = 47.8% misleading in the ThumbnailTruth
   dataset [PREPRINT S15]; hook token counts (GTA 4, Bun 5) are counts of the strings in the
   local prompts [LOCAL].
8. **Discovery limits of this dossier.** The web-search tool returned no results in this
   environment; discovery used sitemaps and scholarly APIs plus direct fetches. A source could
   exist that this route missed — particularly a peer-reviewed YouTube-native thumbnail experiment,
   which none of the fetched sources provides. That absence is itself the honest headline:
   **for YouTube-native causal evidence on thumbnails, the platform's own concurrent
   watch-time testing [OFFICIAL S02, S07] is currently stronger than anything in the literature.**

## 9. Source table

Every number in sections 1–8 traces to a row below. "Measured" states what the source actually
did; "reliability" states the limit that matters for this channel.

| ID | Title (publisher, year) | URL | What it actually measured / states | Reliability note |
|---|---|---|---|---|
| S01 | Add custom thumbnails on YouTube (YouTube Help, n.d.) | https://support.google.com/youtube/answer/72431?hl=en | Upload workflow; recommended 3840x2160 / 2160x3840, min 640 px; 16:9 and 9:16 ratios; Short upload steps | Official spec; eligibility caveats in S10 |
| S02 | A/B test titles & thumbnails (YouTube Help, n.d.) | https://support.google.com/youtube/answer/16391400?hl=en | Up to 3 variants; winner by watch-time share; Winner/Same/Inconclusive; ≤2 weeks; <720p downscales all to 480p; Shorts excluded | Official mechanism; no effect sizes promised |
| S03 | Thumbnail & title tips (YouTube Help, n.d.) | https://support.google.com/youtube/answer/12340300?hl=en | 90% of best-performing videos have custom thumbnails; searchable vs intriguing; Home/Suggested CTR first 24 h; rule-of-thirds tip | Official guidance; tips are prescriptive, not experimental |
| S04 | Impressions & click-through-rate FAQs (YouTube Help, n.d.) | https://support.google.com/youtube/answer/7628154?hl=en | Half of channels/videos CTR 2–10%; new/<100-view wider range; clickbait = high CTR + low AVD; anti-sequential-testing warning | Official definitions/context; aggregate bands only |
| S05 | Understand your YouTube video reach (YouTube Help, n.d.) | https://support.google.com/youtube/answer/9314355?hl=en | Traffic-source taxonomy; AVD, views, unique viewers, "stayed to watch" definitions | Official definitions |
| S06 | Check your YouTube thumbnail impressions and watch time (YouTube Help, n.d.) | https://support.google.com/youtube/answer/9314486?hl=en | Impression counted only if >1 s and ≥50% visible; counted / not-counted surfaces | Official definition |
| S07 | Use Dynamic Thumbnails (YouTube Help, n.d.) | https://support.google.com/youtube/answer/18997321?hl=en | 2–3 thumbnails, continuous per-viewer optimisation for watch time; reliable results need ≥24 h or 30,000 impressions; Shorts excluded | Official mechanism; segment criteria undisclosed |
| S08 | On YouTube's recommendation system (YouTube Blog, 2021) | https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/ | Clicks/watchtime/valued-watchtime signals; 2012 watchtime change −20% views; tabloid demotion +0.5% watchtime/2.5 mo; 2019 borderline −70% US recommended watchtime | Official historical account; platform-wide, dated |
| S09 | YouTube Shorts deep dive (YouTube Blog, 2025) | https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/ | 1-second hook (shock/intrigue/satisfy); thumbnails minor for feed, branding value; 99.9% feed figure is one creator's | Discussion, not a study; n=1 creator figure |
| S10 | Making thumbnails easier on YouTube (YouTube Blog, 2026) | https://blog.youtube/news-and-events/youtube-studio-custom-thumbnail-updates/ | Custom Shorts thumbnails for YPP creators first, expanding; frame selection on desktop | Official announcement; rollout state may differ per channel |
| S11 | Shorts truths: debunking common myths (YouTube Blog, 2025) | https://blog.youtube/creator-and-artist-stories/debunking-common-myths-about-youtube-shorts/ | Separate Shorts/long-form recommendation systems; no evidence Shorts hurt long-form | Official claim; no dataset published |
| S12 | Chucky (MrBeast) on Dynamic Thumbnails, Video A/B (YouTube Blog, 2026) | https://blog.youtube/creator-and-artist-stories/chucky-mrbeast-dynamic-thumbnails-video-ab-youtube-algorithm/ | Segment-aware dynamic serving; judge thumbnail+title+intro holistically; deliver immediately | CASE: largest-channel case; survivorship extreme |
| S13 | Deep Neural Networks for YouTube Recommendations (Google Research / RecSys, 2016) | https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/ | Two-stage candidate generation + ranking at YouTube scale | Peer-reviewed conference paper; 2016 architecture, weights undisclosed |
| S14 | Skill, Luck, or Imitation? (Tariq, arXiv, 2026) | https://arxiv.org/abs/2609.32925 | 3,728 thumbnails, 385 h speech, 56,419 videos: 36 content measures ≤1.1% of within-channel views; look-copying ≈ 0, topic-copying pays; first hit +164% later views | PREPRINT; vlogger/complete-history sample; not peer-reviewed as fetched |
| S15 | ThumbnailTruth (Naveed et al., arXiv, 2025) | https://arxiv.org/abs/2509.04714 | 2,843 videos / 8 countries, 1,359 misleading (>7.6B views); best detector accuracy 93.8% | PREPRINT; detection study, not a CTR-cause study |
| S16 | Click me…! influence of clickbait (Jung et al., PLOS ONE, 2022) | https://doi.org/10.1371/journal.pone.0266743 | >4,400 Facebook posts / 10 news sources: some clickbait features raise interaction, others lower it; questions clickbait→CTR assumption | Peer-reviewed; Facebook/news, not YouTube video retention |
| S17 | Judgments at Gaze Value (Palcu et al., Frontiers in Psychology, 2017) | https://doi.org/10.3389/fpsyg.2017.00881 | Eye-tracking: faces capture attention (animated > static); gaze to product ↑ product looks and purchase intention | Peer-reviewed lab/field-adjacent; banner ads, fictional shop |
| S18 | Face Presence and Gaze Direction in Print Advertisements (J. Advertising Research, 2018) | https://doi.org/10.2501/JAR-2018-004 | Face + product-directed gaze strongly affect attention, memory, evaluation, purchase intention | Peer-reviewed; print ads — transfer direction only (abstract-level access) |
| S19 | The psychology of curiosity (Loewenstein, Psychological Bulletin, 1994) | https://doi.org/10.1037/0033-2909.116.1.75 | Curiosity as knowledge-gap deprivation; intensity, transience, disappointment when satisfied | Peer-reviewed theory/review; no platform effect sizes |
| S20 | Guided Search 6.0 (Wolfe, Psychonomic Bulletin & Review, 2021) | https://doi.org/10.3758/s13423-020-01859-9 | 5 preattentive guidance sources → priority map; attention ~20×/s; fixation-proximity bias | Peer-reviewed model; lab visual search |
| S21 | Rule of Thirds and Simplicity for Image Aesthetics (IEEE MMSP, 2021) | https://doi.org/10.1109/MMSP53017.2021.9733554 | Best thirds accuracy 0.84 public datasets vs 0.67 expert-annotated (~1,100 imgs); simplicity 0.94 / 0.79 | Peer-reviewed ML benchmark; measures annotator agreement, not clicks |
| S22 | What makes you click? question headlines (Social Influence, 2013) | https://doi.org/10.1080/15534510.2013.847859 | 2 field experiments: question > declarative headlines; self-referencing strongest; topic-dependent | Peer-reviewed; CMC readership, no YouTube CTR (abstract-level access) |
| S23 | Unpacking Algorithmic Bias in YouTube Shorts by Analyzing Thumbnails (HICSS, 2025) | https://doi.org/10.24251/HICSS.2025.304 | Caption/topic analysis of Shorts thumbnails: drift from serious geopolitics to entertainment in recommendations | Peer-reviewed conference paper; bias/topic study, not a design rule |
| S24 | Visual and Verbal Means to Attract our Clicks (Riyandi, NOTION, 2022) | https://doi.org/10.12928/notion.v4i1.5773 | Descriptive multimodal analysis of 4 most-viewed podcast thumbnails: image+text jointly in line with content | Peer-reviewed journal; n=4, survivorship-selected, no outcome measure |
| S25 | Text readability and legibility on iPad (Technical Gazette, 2017) | https://doi.org/10.17559/TV-20160225140202 | 220 students: sans > serif at small sizes, no diff. at larger; 2-column hardest; ≥79 chars/row legible | Peer-reviewed experiment; body text on iPad |
| S26 | How to design font size for older adults (Frontiers in Psychology, 2022) | https://doi.org/10.3389/fpsyg.2022.931646 | Systematic review: larger preferred with a critical decline size; measure as visual angle | Peer-reviewed review; older-adult mobile reading |
| S27 | Legibility, Readability, and Comprehension (Nielsen, NNGroup, 2015) | https://www.nngroup.com/articles/legibility-readability-comprehension/ | Large type, high contrast, plain background, clean typeface for legibility | Practitioner research synthesis; desktop web |
| S28 | How Users Read on the Web (Nielsen, NNGroup, 1997) | https://www.nngroup.com/articles/how-users-read-on-the-web/ | 79% scan / 16% read word-by-word; concise +58%, scannable +47%, combined +124% measured usability | Practitioner research; 1997 desktop web — direction only |
| S29 | YouTube Thumbnail Study: 500 Breakout Thumbnails (vidIQ, 2026) | https://vidiq.com/research/youtube-thumbnail-study/ | 500 breakouts/30 niches: face 69%/75%/80% (all/top100/top50); contrast 56%/50%/46%; median overlay 5 words; no-text 28%; exaggerated 5% | VENDOR: breakout-selected, ≥10k subs/≥50k views, ≥18× cutoff; prevalence ≠ causation (stated by vidIQ) |
| S30 | YouTube Shorts Thumbnails guide (vidIQ, updated 2026) | https://vidiq.com/blog/post/youtube-shorts-custom-thumbnails/ | Covers absent from feed, present in channel/search/shelf/subs/home; ~900x1160 safe window (380/380/120/60 px); desktop upload rollout; no Shorts A/B | VENDOR guide; safe-zone pixels are vendor-estimated, not official |
| S31 | How to Improve Your YouTube CTR with Better Thumbnails (vidIQ, updated 2026) | https://vidiq.com/blog/post/youtube-custom-thumbnails-ctr/ | Vendor CTR bands (3–4% average, 5–7% good) echoing S04; unsourced "2× fixation" and "up to 38%" claims | VENDOR: bands are unsourced aggregates; two claims rejected as folklore in section 4.4 |
| S32 | Understand your YouTube audience (YouTube Help, n.d.) | https://support.google.com/youtube/answer/9314416?hl=en | Audience tab metrics incl. returning viewers definition | Official definitions |

Local sources cited as [LOCAL]: `PLAYBOOK.md` sections 2 and 4; `docs/thumbnails.md`;
`templates/retro.md`; `episodes/2026-12-12-gta-6-30fps-city/scripts/longform.md` and
`short-01.md`; `episodes/2026-12-15-bun-aot/scripts/longform.md` and `short-01.md`; both
episodes' `cuts/*/thumbnail.md`.
