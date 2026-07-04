# OSCOLA referencing game

A web-based game teaching University of Liverpool law students OSCOLA legal referencing (5th edition). To be hosted online (Netlify) for students to play. Build as a deployable, self-contained web app; no server-side dependencies unless there is a clear, stated case for one.

## Source of truth

The updated **OSCOLA Quick Guide (5th edition)** in this project is the single authoritative source for every citation rule, example, and correct answer. It is the version pitched at our students and is authoritative for our institution. Base everything on it.

- Do not invent OSCOLA rules or draw them from training data, which may be out of date or reflect the 4th edition.
- If an older OSCOLA 4th edition file appears anywhere in the project, ignore it entirely. It is superseded and wrong for our purposes.
- Where the Quick Guide signposts the full 5th edition for material beyond its scope (e.g. Chapter 4 on international sources), the game does the same: teach what the Quick Guide covers, signpost the full 5th edition beyond it, and never invent rules to fill a gap.
- If something is not in the Quick Guide, flag it rather than guessing.
- The Liverpool OSCOLA guidance page is background on house context and register only, not a rules source.

## Non-negotiables

- **Accuracy.** Citation content must exactly match the Quick Guide. When in doubt, check the source; do not resolve uncertainty silently.
- **Auditable content.** Keep all citation content (rules, examples, correct answers, feedback) in data files I can read and correct on their own, separate from game logic. Do not bury citation content in code.
- **UK English** throughout.
- **Lean, not over-engineered.** Prefer simple tools that work over elaborate ones. Do not rebuild what is already working.

## Repository

Structure as a clean project with a sensible layout. I am using this to learn a git branch-and-pull-request workflow, so keep the repo tidy and the history reviewable.

## Design priority: approachable, not intimidating

The game must not feel long, dry, or time-consuming. Referencing already feels fiddly to most students, so the priority is that it feels light and approachable, gives quick wins early, and lets someone do a short, satisfying burst and stop whenever they like with progress saved. Coverage should be reasonably broad across the main source types, but broken into small, self-contained chunks students dip into, not one long sequence. If breadth and approachability conflict, keep it approachable and make the extra depth optional.

## How to work

Propose before building. For anything substantial, set out the approach and the decisions you want my input on, and wait. Do not build the whole thing before checking in. We iterate.
