# OSCOLA Essentials

A web-based game for learning OSCOLA legal referencing (5th edition) in short,
approachable bursts — for anyone starting out with legal citation. Built as a
self-contained static web app for hosting on Netlify. It uses the University of
Liverpool OSCOLA Quick Guide as its source of truth, but is not exclusive to
Liverpool students.

The single source of truth for every rule, example and correct answer is the
**OSCOLA Quick Guide (5th edition)** in [oscola-quick-guide.md](oscola-quick-guide.md).
See [CLAUDE.md](CLAUDE.md) for the standing project rules.

## Running it locally

The app is plain HTML/CSS/JavaScript with no build step, but it loads its
content with `fetch`, so it needs to be served over HTTP (opening `index.html`
straight from the file system will not work). Any static server does:

```
npx serve .
```

or

```
py -m http.server 8000
```

then open the address it prints (e.g. `http://localhost:8000`).

## Project layout

```
index.html              App shell
css/styles.css          All styling
js/                     Game logic (no citation content in here)
  main.js               Entry point and view switching
  certificate.js        The completion certificate (name never stored)
  home.js               Home screen with staged reveal
  engine.js             Runs a level: intro cards, questions, results
  questions.js          Renders and marks each question type
  state.js              Progress, saved to localStorage
  data.js               Loads JSON content files
  format.js             Renders *italics* markup safely
data/                   ALL citation content lives here (auditable)
  modules.json          Registry of strands, modules, levels and the capstone
  foundations.json      The Foundations module content (one file per module)
  final-quiz.json       The final quiz: pass mark and a pool of question ids
tools/
  validate-content.mjs  Content sanity checker (run with Node)
```

## Editing content

All questions, citations, feedback and rule references live in `data/*.json`,
deliberately separate from the game logic, so they can be reviewed and
corrected on their own.

Conventions:

- Italics are written with asterisks: `*Administrative Law*` renders as
  <i>Administrative Law</i>. Everything else is plain text (no HTML).
- Every question carries a `ruleRef` naming the Quick Guide section it is
  based on, so answers can be audited against the source.
- A question may carry an optional `teach` block (`body`, plus optional
  `title` and `example`) — a rule card shown directly above the question,
  so the student reads the rule first and immediately applies it.
- UK English throughout.

Question types the engine understands:

| Type      | What the student does                                              |
|-----------|--------------------------------------------------------------------|
| `choice`  | Pick the correct option (Spot it)                                   |
| `gapfill` | Complete a citation by choosing the missing fragment (Fix it)       |
| `build`   | Assemble a citation or sequence from shuffled fragments (Build it)  |
| `sort`    | Place each source into the correct category, one at a time          |

## The final quiz and certificate

Completing every level unlocks a final quiz: a random selection (see
`data/final-quiz.json`) drawn from the existing question pool, served without
rule cards. Passing it lets the student render a completion certificate with
their name and download it as a PNG. The name is drawn onto the image in the
browser and never stored or transmitted; only the score and pass state are
kept in localStorage. The certificate is not secure evidence of completion —
treat it as a nudge, not an assessment.

## Validating content

After editing anything in `data/`, run:

```
node tools/validate-content.mjs
```

It checks the structural things that are easy to get wrong (missing fields,
answer indexes out of range, duplicate IDs, unbalanced `*italics*` markers).
It cannot check OSCOLA accuracy — that is always verified against the Quick
Guide by a human.

## Deployment

The repository root is the site: deploy it to Netlify as a static site with
no build command and the publish directory set to the repo root.
