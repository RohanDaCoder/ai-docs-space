# Lesson — monetization disclosure, CTR and retention rules

Date: 2026-12-15
Version: 0.4

## Observation

External AI-documentary workflows were compared against this repository in
`docs/research/2026-12-15-ai-documentary-workflows.md`. The P0 findings that
require a rule change now, not a tooling change:

1. **Disclosure is a publish-time decision we did not record anywhere.** YouTube
   requires disclosure at upload for AI content that makes a real person appear
   to say or do things they did not, alters footage of a real event or place,
   or generates a realistic scene that did not occur. Minor or non-realistic
   uses (production assistance, clearly animated or illustrative content) do
   not require disclosure. Undisclosed realistic content risks manual
   labelling, removal, or YPP suspension; disclosed content alone does not
   limit audience or monetization eligibility.
2. **Thumbnail A/B testing is native and watch-time based.** YouTube allows up
   to 3 titles and/or thumbnails per video, decided by watch-time share (not
   CTR alone), completing within about 2 weeks, desktop Studio only, and not
   available for Shorts. Thumbnails below 1280x720 downscale all variants to
   480p; 3840x2160 is the recommended upload size. Our single-thumbnail
   workflow has no variant or test step.
3. **Retention heuristics conflict with our style guide and need measurement,
   not adoption.** Practitioner descriptions propose cutting dead pauses,
   a pattern interrupt roughly every 20 seconds, and re-hooks at the quarter
   marks. Our sanctioned slow purposeful motion and silence-before-reveal
   conflict with wholesale pause-cutting, so quarter re-hooks (chapter-end
   questions) and per-scene pattern-change logging are an experiment to
   measure via the retro, not a rewrite.
4. **Shorts-to-long-form linking was missing.** YouTube's own guidance is to
   link a Short to the companion long-form video (Related Video) with a clear
   payoff call to action, as a metadata link, not a trailer edit.

## Change

- `PLAYBOOK.md` 0.4: record a GenAI-disclosure decision per cut before publish
  (section 9), never generate fake archival footage or imagery of real events
  or people (section 4), and run quarter re-hooks plus shotlist pattern-change
  logging as a measured retention experiment (section 2). Silence-before-reveal
  stays sanctioned; do not cut every pause wholesale.
- `docs/pipeline.md`: quarter re-hooks in the script stage, pattern-change
  type per scene in the shotlist, and the disclosure decision before publish.
- `docs/style-guide.md`: quarter re-hook line in long-form structure; Related
  Video link and payoff CTA note in Short structure.
- `docs/thumbnails.md`: A/B variants section (up to 3, one variable each,
  export sizes, watch-time-share judging, retro outcome). The existing
  single-thumbnail workflow is unchanged; Shorts are excluded from A/B.
- `docs/social.md`: disclosure is decided at publish in Studio and recorded
  in `social/metadata.md`; Shorts get their Related Video link in Studio.
- GTA episode: `## AI disclosure` record appended to
  `episodes/2026-12-12-gta-6-30fps-city/social/metadata.md` for the operator
  to confirm at publish. No API field is set by this change.
- `templates/retro.md`: optional post-publish audience-results fields.

## Evidence

- Full comparison: `docs/research/2026-12-15-ai-documentary-workflows.md`
  (P0-1 to P0-4, plus the Avoid section on inauthentic-content and
  fake-archival risk).
- YouTube, disclosing use of GenAI content:
  https://support.google.com/youtube/answer/14328491?hl=en
- YouTube, channel monetization policies (inauthentic content):
  https://support.google.com/youtube/answer/1311392?hl=en
- YouTube, A/B test titles and thumbnails:
  https://support.google.com/youtube/answer/16391400?hl=en
- YouTube, add custom thumbnails (size and format recommendations):
  https://support.google.com/youtube/answer/72431?hl=en
- YouTube, understand your video reach (metric definitions for the retro):
  https://support.google.com/youtube/answer/9314355?hl=en

## Rules affected

- `PLAYBOOK.md` section 2, rule 7: quarter re-hooks and pattern-change logging
  as a retention experiment.
- `PLAYBOOK.md` section 4, rule 9: no fake archival footage or imagery of real
  events or people; generated b-roll visibly illustrative or disclosed.
- `PLAYBOOK.md` section 9, rule 7: GenAI-disclosure decision recorded per cut
  before publish, Studio AI-use field set accordingly.

## Open question

The analytics feedback loop is not yet implemented (research P1-5): there is
no post-publish stage that flows impressions, CTR, average view duration,
retention drops, traffic sources, and A/B outcomes into the next brief. This
change only adds the optional audience-results fields to `templates/retro.md`
and the A/B outcome recording. Revisit a manual post-publish retro stage
after the first A/B and retention results exist; no analytics automation
until manual cycles prove the fields.
