# AI handover note

Written for whoever (human or AI) picks this project up next. Keep this file
updated as things change — it's meant to save a re-read of the whole repo.

## 1. What this project is

**OSCOLA Essentials** — a small web app that teaches OSCOLA legal referencing
(5th edition) through short, interactive levels: multiple choice, drag/tap
citation-building, sorting sources into a bibliography, and a final quiz that
unlocks a downloadable completion certificate (PDF/PNG).

Built for a non-technical owner (the user) working with an AI pair-programmer
across many sessions. Plain HTML/CSS/JS, **no build step, no framework, no
backend** — deliberately, so it stays cheap to host and easy to hand off.
Content (all citation rules, examples, questions) lives entirely in `data/*.json`,
separate from the code in `js/`, so non-developers can edit content without
touching logic.

The single source of truth for every OSCOLA rule is
`oscola-quick-guide.md` (the University of Liverpool's Quick Guide, 5th
edition) in the repo root. **Never invent or "correct" a citation rule from
general knowledge — check that file, or flag the gap to the user.**

Read `CLAUDE.md` in the repo root for the full standing project rules
(pedagogy, tone, non-negotiables). Read `README.md` for the file layout and
how to run/validate the project locally.

## 2. Hosting / deployment

- **GitHub:** `https://github.com/tikka84-cmd/oscola-essentials` (public).
  This is the source of truth for the code.
- **Netlify:** connected to that GitHub repo, auto-deploys on push to `main`.
  No build command, publish directory is the repo root.
- **Important quirk:** the user's command line has a *stale/wrong* GitHub
  credential cached (an old work-email account), which hijacks `git push`
  from a terminal and hangs waiting on the wrong account's auth. **The user
  pushes via GitHub Desktop**, which is correctly signed in as `tikka84-cmd`.
  If you're an AI assistant with terminal access, you generally cannot push
  for the user — prepare the commit and ask them to push via Desktop.
- **Future plan (user's stated intent, not yet started):** may eventually
  self-host on a University of Liverpool PWS instead of/alongside Netlify.
  The app already uses only relative paths (`data/modules.json`, not
  `/data/modules.json`), so it should work unmodified at any subpath. Two
  things to verify on that host if/when it happens: that `.json` is served
  with a correct MIME type, and that cache headers aren't so aggressive that
  content edits go stale for returning visitors (Netlify handles this fine
  by default; a bare Python/IIS server may not).

## 3. Key design/content decisions already made

These came out of extensive back-and-forth with the user — don't re-litigate
them without reason:

- **Depth bar:** each source-type module teaches only the essentials
  (recognise it, the standard footnote shape, the most common pinpoint, one
  memorable principle) then signposts the Quick Guide for edge cases. Test
  for every question: *"will a first-year need this in their first two
  essays?"* Deliberately not comprehensive — breadth was cut multiple times
  in favour of completion and low intimidation.
- **No question tests anything not yet taught.** Every question is preceded
  by a card or inline "teach" block covering the rule it needs.
- **Citations are built from fragments (tap or drag), never free-typed.**
- Content string markup: `*italic*`, `**bold**`, `[text](url)` links,
  `^{n}` superscript, `\n` line breaks — see `js/format.js` `renderRich()`.
- **No em dashes anywhere in content or UI copy** — the user considers them
  an "AI tell" and asked for hyphens instead. This is a hard style rule.
- **No accounts, no backend, no analytics.** Progress lives in
  `localStorage` only. The certificate name is used only client-side to
  draw the certificate and is never stored or transmitted.
- **UK English throughout.**
- Full audience is intentionally **not just Liverpool students** — copy was
  softened from Liverpool-specific framing to "law schools across the UK",
  though the Quick Guide is still credited as the source guide by name.
- **Accessibility matters to the user** (HE sector audience, WCAG 2.1 AA is
  the legal target under the Public Sector Bodies Accessibility Regs 2018).
  An axe-core audit pass was done; see section 4.

## 4. Known remaining edits or concerns

- **`docs/accessibility-statement.md`** is a drafted GOV.UK-model statement
  with `[placeholder]` fields (responsible department, contact email, app
  URL, test dates) that only the user/institution can fill in. **Do not
  publish/link it from the app until those are filled in** — especially the
  compliance-status line, which currently correctly says "partially
  compliant, full AT audit planned" rather than overclaiming.
- **`docs/manual-accessibility-checklist.md`** — a screen-reader/keyboard/
  zoom/colour test script, not yet run by a human. Automated testing (axe-core)
  passed on all major views after fixes, but that only covers ~a third of
  WCAG; a real assistive-tech walkthrough hasn't happened yet.
- **No footer link to the accessibility statement yet** — deliberately
  withheld until the statement is filled in (see above). Quick to add once
  it's ready.
- The "More sources" modules (EU, official publications, websites/media,
  international) were **cut entirely**, not just deprioritised — replaced by
  a "Beyond the basics" link-out card. If ever revisited, old content for
  some of these may still exist in git history but was deliberately removed
  from the live app.
- App name is **"OSCOLA Essentials"** (renamed from an earlier "Cite Right"
  after a trademark-ish clash was spotted with "Cite Them Right").

## 5. Maintenance by non-technical colleagues

This is a real, near-term concern the user raised. Current state:

- All citation content is isolated in `data/*.json` — a colleague comfortable
  editing structured text *could* edit a question's wording or answer
  without touching `js/`. But raw JSON (matching braces/quotes/commas) is
  still a barrier for a fully non-technical person.
- `tools/validate-content.mjs` (run with `node tools/validate-content.mjs`)
  catches structural mistakes (missing fields, bad references, unbalanced
  markup) before a bad edit ships — this is the safety net and should be run
  after any content change.
- **No content-editing UI exists.** If the user needs a colleague with zero
  coding comfort to update content regularly, that's a real gap — worth
  discussing whether a lightweight admin form or a stricter/simpler content
  format is worth building before handover, or whether the plan is that
  content changes always route through someone comfortable with JSON + git.

## 6. Suggested future workflow

- Small changes: edit `data/*.json` or `css/styles.css`, run the validator,
  commit, **push via GitHub Desktop** (not terminal git, per the credential
  issue above), Netlify auto-deploys in ~1 minute.
- Bigger feature/content work: branch + PR is the user's stated preferred
  workflow (they're using this project partly to learn that workflow) —
  prefer that over direct commits to `main` for anything non-trivial.
- Before any deploy of visible changes, sanity-check in a live browser
  preview, not just the validator — the validator only checks structure, not
  OSCOLA accuracy or visual/UX correctness.
- If picking this up as a new AI assistant: read `CLAUDE.md` first, then
  skim recent `git log` for the latest decisions, then this file for context
  git log won't capture (hosting quirks, deferred work, why things are the
  way they are).
