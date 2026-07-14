# Manual accessibility checklist for OSCOLA Essentials

Automated tools (we use axe-core) catch only about a third of accessibility
issues. This checklist covers the rest: keyboard, screen reader, zoom, motion
and colour. Work through it once and record the result against each item; that
record is what lets you honestly claim WCAG 2.1 AA in the accessibility
statement.

Test on a deployed URL, not a local file. Suggested combinations:

- **Keyboard only** (unplug/ignore the mouse) in any browser.
- **Screen reader:** NVDA with Firefox (free, Windows) or VoiceOver with Safari
  (built into Mac). Test at least one.

Mark each: **Pass / Fail / Note**.

---

## 1. Keyboard only (no mouse)

- [ ] You can reach every control with **Tab** (and go back with **Shift+Tab**):
      home level rows, module cards, all buttons, links, the reset button, the
      certificate name field and download buttons.
- [ ] The item that has focus is always **clearly outlined** (a blue outline).
- [ ] **Enter / Space** activates buttons and links.
- [ ] In a level's **intro cards**, you can move with Next / Previous.
- [ ] In a **choice** question, you can select each option and read the feedback.
- [ ] In a **build** question (e.g. "Build the footnote"), you can place each
      piece by focusing it and pressing Enter/Space, then use **Check**. You do
      **not** need to drag.
- [ ] In a **sort** question, you can pick a section for each source.
- [ ] The **Recap** tab can be opened and closed.
- [ ] The **Reset progress** dialog: you can confirm or cancel, and **Escape**
      closes it.
- [ ] Focus never gets **trapped** anywhere, and never disappears (after
      pressing Next, focus should be on the new question, not lost).
- [ ] Nothing is operable **only** by mouse.

## 2. Screen reader

Turn on the screen reader and navigate with the keyboard.

- [ ] On each screen change (opening a level, moving to the next question,
      reaching results, opening the certificate) the screen reader **announces
      the new content** rather than staying silent.
- [ ] Headings are announced and make sense when you list them (screen readers
      can jump by heading).
- [ ] After you answer a question, the **feedback** ("Not quite" / "Correct"
      plus the explanation) is **read out**.
- [ ] The certificate name field is announced with its label ("Your name for
      the certificate").
- [ ] The certificate itself is announced as an image ("Certificate of
      completion"); the same details appear as text.
- [ ] Buttons read as buttons with sensible names; links read as links.
- [ ] Decorative bits (progress bars) are **not** announced as clutter.

## 3. Zoom and reflow

- [ ] Zoom the browser to **400%** (Ctrl/Cmd and +). Text reflows into a single
      column; nothing is cut off and there is no horizontal scrolling of the
      whole page.
- [ ] At a narrow phone width (~320px) the layout still works and no content is
      clipped.

## 4. Reduced motion

- [ ] Turn on "reduce motion" in your OS (Windows: Settings > Accessibility >
      Visual effects; Mac: System Settings > Accessibility > Display). Reload:
      the fade-in animations should no longer play.

## 5. Colour

- [ ] View a few screens in greyscale (or imagine no colour). Correct/incorrect
      answers are still distinguishable because they always have **text**
      ("Correct" / "Not quite"), not colour alone.
- [ ] Text is comfortably readable against its background everywhere.

---

## If you find a problem

Note it here (screen, what happened, which test), and raise it so it can be
fixed. Small issues are usually a quick CSS or ARIA change.

| Screen | Issue | Test (keyboard / SR / zoom / colour) |
|--------|-------|--------------------------------------|
|        |       |                                      |
