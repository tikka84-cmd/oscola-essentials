// Renders and marks the four question types. Each renderer receives the
// question object from a data file and a callbacks object:
//   onResult({ earned, max }) - fired exactly once, when the question is
//   fully answered and its feedback is on screen.
// Renderers own their inline feedback; the engine owns the Next button.

import { el, renderRich, shuffle } from './format.js';

export function maxPoints(question) {
  if (question.type === 'sort') return question.items.length;
  if (question.type === 'build' && question.sections) return question.sections.length;
  return 1;
}

export function renderQuestion(question, mount, callbacks) {
  if (question.teach) mount.append(teachBlock(question.teach));
  const renderer = RENDERERS[question.type];
  renderer(question, mount, callbacks);
}

// A rule card shown directly above a question, so the student reads the
// rule first and then immediately applies it.
function teachBlock(teach) {
  const box = el('div', 'teach');
  box.append(el('p', 'teach-kicker', 'The rule'));
  if (teach.title) box.append(el('p', 'teach-title', renderRich(teach.title)));
  box.append(el('p', 'teach-body', renderRich(teach.body)));
  if (teach.example) box.append(el('p', 'q-citation', renderRich(teach.example)));
  return box;
}

const RENDERERS = {
  choice: renderChoice,
  gapfill: renderGapfill,
  build: renderBuild,
  sort: renderSort,
};

// ---------- shared bits ----------

function promptBlock(question) {
  const wrap = el('div', 'q-prompt');
  wrap.append(el('p', 'q-prompt-text', renderRich(question.prompt)));
  if (question.citation) {
    wrap.append(el('p', 'q-citation', renderRich(question.citation)));
  }
  if (question.footnotes?.length) {
    wrap.append(footnotePanel(question.footnotes));
  }
  return wrap;
}

// A block of numbered footnotes, styled like the foot of an essay page -
// superscript markers and all, so students see the real thing. Items are
// plain strings (numbered 1, 2, 3…) or { n, text } to show a true number,
// e.g. when a question displays just "footnote 4" from an earlier list.
export function footnotePanel(footnotes) {
  const panel = el('div', 'footnotes');
  footnotes.forEach((note, i) => {
    const num = typeof note === 'object' ? note.n : i + 1;
    const text = typeof note === 'object' ? note.text : note;
    const row = el('p', 'footnote-row');
    row.append(el('sup', 'footnote-num', String(num)), el('span', null, ' ' + renderRich(text)));
    panel.append(row);
  });
  return panel;
}

function feedbackPanel({ correct, heading, body, question }) {
  const panel = el('div', `feedback ${correct ? 'feedback-correct' : 'feedback-wrong'}`);
  // Announce the result and explanation to screen readers (WCAG 4.1.3).
  panel.setAttribute('role', 'status');
  panel.append(el('p', 'feedback-heading', heading ?? (correct ? randomPraise() : 'Not quite.')));
  if (body) panel.append(el('p', 'feedback-body', renderRich(body)));
  if (question.explain) panel.append(el('p', 'feedback-body', renderRich(question.explain)));
  if (question.ruleRef?.label) {
    panel.append(el('p', 'feedback-rule', `Quick Guide: ${renderRich(question.ruleRef.label)}`));
  }
  return panel;
}

const PRAISE = ['Spot on.', 'Exactly right.', 'Nicely done.', 'Correct.', 'That’s it.'];
function randomPraise() {
  return PRAISE[Math.floor(Math.random() * PRAISE.length)];
}

// ---------- choice ----------

function renderChoice(question, mount, { onResult }) {
  mount.append(promptBlock(question));
  const list = el('div', 'options');
  const options = shuffle(
    question.options.map((opt, i) => ({ ...opt, isCorrect: i === question.correct }))
  );

  const buttons = options.map((opt) => {
    const btn = el('button', 'option', renderRich(opt.text));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      buttons.forEach((b) => (b.disabled = true));
      btn.classList.add(opt.isCorrect ? 'option-correct' : 'option-wrong');
      if (!opt.isCorrect) {
        buttons[options.findIndex((o) => o.isCorrect)].classList.add('option-reveal');
      }
      mount.append(
        feedbackPanel({
          correct: opt.isCorrect,
          body: !opt.isCorrect ? opt.explain : null,
          question,
        })
      );
      onResult({ earned: opt.isCorrect ? 1 : 0, max: 1 });
    });
    list.append(btn);
    return btn;
  });

  mount.append(list);
}

// ---------- gapfill ----------
// question.template contains '___' where the missing fragment goes.

function renderGapfill(question, mount, { onResult }) {
  mount.append(promptBlock(question));

  const [before, after] = question.template.split('___');
  const gap = el('span', 'gap', '&nbsp;');
  const citation = el('p', 'q-citation');
  citation.append(
    el('span', null, renderRich(before)),
    gap,
    el('span', null, renderRich(after ?? ''))
  );
  mount.append(citation);

  const list = el('div', 'options options-chips');
  const options = shuffle(
    question.options.map((opt, i) => ({ ...opt, isCorrect: i === question.correct }))
  );

  const buttons = options.map((opt) => {
    const btn = el('button', 'chip', renderRich(opt.text));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      buttons.forEach((b) => (b.disabled = true));
      const right = options.find((o) => o.isCorrect);
      gap.innerHTML = renderRich(right.text);
      gap.classList.add(opt.isCorrect ? 'gap-correct' : 'gap-corrected');
      btn.classList.add(opt.isCorrect ? 'option-correct' : 'option-wrong');
      mount.append(
        feedbackPanel({
          correct: opt.isCorrect,
          body: !opt.isCorrect ? opt.explain : null,
          question,
        })
      );
      onResult({ earned: opt.isCorrect ? 1 : 0, max: 1 });
    });
    list.append(btn);
    return btn;
  });

  mount.append(list);
}

// ---------- build ----------
// A tray of shuffled fragments the student orders by tap (append / send back)
// or drag (including reordering). The answer order is always read from the
// DOM, so both interactions stay in sync. Returns { answerRow, pool, read,
// lock } so both the plain build and the sectioned build can reuse it.

function buildTray({ fragments, distractors = [], vertical, onChange }) {
  const answerRow = el('div', `build-answer ${vertical ? 'build-answer-vertical' : ''}`);
  const pool = el('div', 'build-pool');
  const textOf = new Map();
  let locked = false;
  let dragging = null;

  for (const text of shuffle([...fragments, ...distractors])) {
    const chip = el('button', 'chip', renderRich(text));
    chip.type = 'button';
    chip.draggable = true;
    textOf.set(chip, text);

    chip.addEventListener('click', () => {
      if (locked) return;
      (chip.parentElement === pool ? answerRow : pool).append(chip);
      onChange?.();
    });
    chip.addEventListener('dragstart', (e) => {
      if (locked) {
        e.preventDefault();
        return;
      }
      dragging = chip;
      e.dataTransfer.effectAllowed = 'move';
    });
    chip.addEventListener('dragend', () => {
      dragging = null;
    });
    pool.append(chip);
  }

  function makeDropZone(zone, position) {
    zone.addEventListener('dragover', (e) => {
      if (dragging && !locked) {
        e.preventDefault();
        zone.classList.add('drop-hover');
      }
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drop-hover'));
    zone.addEventListener('drop', (e) => {
      zone.classList.remove('drop-hover');
      if (!dragging || locked) return;
      e.preventDefault();
      const before = position ? position(e) : null;
      if (before) zone.insertBefore(dragging, before);
      else zone.append(dragging);
      onChange?.();
    });
  }

  makeDropZone(pool, null);
  makeDropZone(answerRow, (e) =>
    [...answerRow.querySelectorAll('.chip')].find((c) => {
      const r = c.getBoundingClientRect();
      return vertical
        ? e.clientY < r.top + r.height / 2
        : e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2);
    })
  );

  return {
    answerRow,
    pool,
    read: () => [...answerRow.querySelectorAll('.chip')].map((c) => textOf.get(c)),
    hasPlaced: () => Boolean(answerRow.querySelector('.chip')),
    lock: (correct) => {
      locked = true;
      answerRow.classList.add(correct ? 'build-correct' : 'build-wrong');
    },
  };
}

function briefCard(question, mount) {
  if (!question.brief?.length) return;
  const card = el('div', 'brief');
  card.append(el('p', 'brief-title', 'Source details'));
  for (const field of question.brief) {
    const row = el('p', 'brief-row');
    row.append(
      el('span', 'brief-label', renderRich(field.label) + ':'),
      el('span', 'brief-value', ' ' + renderRich(field.value))
    );
    card.append(row);
  }
  mount.append(card);
}

function renderBuild(question, mount, callbacks) {
  // A build with `sections` assembles a document one section at a time.
  if (question.sections) return renderSectionedBuild(question, mount, callbacks);

  mount.append(promptBlock(question));
  briefCard(question, mount);

  const checkBtn = el('button', 'btn btn-check', 'Check');
  checkBtn.type = 'button';
  checkBtn.disabled = true;

  const tray = buildTray({
    fragments: question.fragments,
    distractors: question.distractors,
    vertical: question.layout === 'vertical',
    onChange: () => {
      checkBtn.disabled = !tray.hasPlaced();
    },
  });

  checkBtn.addEventListener('click', () => {
    checkBtn.disabled = true;
    const attempt = tray.read();
    const correct =
      attempt.length === question.fragments.length &&
      attempt.every((text, i) => text === question.fragments[i]);
    tray.lock(correct);
    mount.append(
      feedbackPanel({
        correct,
        body: correct ? null : `The correct order is: ${question.fragments.join(' ')}`,
        question,
      })
    );
    callbacks.onResult({ earned: correct ? 1 : 0, max: 1 });
  });

  mount.append(
    el(
      'p',
      'build-hint',
      question.hint ?? 'Tap or drag the pieces into order. Tap a placed piece to put it back.'
    ),
    tray.answerRow,
    tray.pool,
    checkBtn
  );
}

// ---------- sectioned build ----------
// question.sections: [{ heading, fragments, distractors }]. The student fills
// one section at a time, watching the document build up. Scores one point per
// section put in the right order. Works on touch, since each section is a
// short tap-in-order build.

function renderSectionedBuild(question, mount, { onResult }) {
  mount.append(promptBlock(question));

  const built = el('div', 'biblio-built');
  const stage = el('div', 'sectioned-stage');
  mount.append(built, stage);

  let index = 0;
  let earned = 0;

  function renderBuilt() {
    built.replaceChildren();
    for (let i = 0; i < index; i++) {
      const s = question.sections[i];
      const block = el('div', 'biblio-section');
      block.append(el('p', 'biblio-heading', renderRich(s.heading)));
      for (const entry of s.fragments) block.append(el('p', 'biblio-entry', renderRich(entry)));
      built.append(block);
    }
  }

  function showSection() {
    renderBuilt();
    stage.replaceChildren();
    if (index >= question.sections.length) return;

    const section = question.sections[index];
    stage.append(
      el('p', 'sectioned-count', `Section ${index + 1} of ${question.sections.length}`),
      el('p', 'biblio-heading biblio-heading-live', renderRich(section.heading)),
      el('p', 'build-hint', 'Add these entries in the right order:')
    );

    const checkBtn = el('button', 'btn btn-check', 'Check');
    checkBtn.type = 'button';
    checkBtn.disabled = true;

    const tray = buildTray({
      fragments: section.fragments,
      distractors: section.distractors,
      vertical: true,
      onChange: () => {
        checkBtn.disabled = !tray.hasPlaced();
      },
    });

    checkBtn.addEventListener('click', () => {
      checkBtn.disabled = true;
      const attempt = tray.read();
      const correct =
        attempt.length === section.fragments.length &&
        attempt.every((text, i) => text === section.fragments[i]);
      if (correct) earned += 1;
      tray.lock(correct);

      const note = el(
        'div',
        `sort-note ${correct ? 'feedback-correct' : 'feedback-wrong'}`,
        correct
          ? renderRich(randomPraise())
          : renderRich(`The right order here is: ${section.fragments.join('  ·  ')}`)
      );
      note.setAttribute('role', 'status');
      stage.append(note);

      index += 1;
      if (index < question.sections.length) {
        const next = el('button', 'btn btn-primary', 'Next section');
        next.type = 'button';
        next.addEventListener('click', showSection);
        stage.append(next);
      } else {
        renderBuilt();
        stage.replaceChildren();
        mount.append(
          feedbackPanel({
            correct: earned === question.sections.length,
            heading: `Bibliography complete - ${earned} of ${question.sections.length} sections in the right order.`,
            question,
          })
        );
        onResult({ earned, max: question.sections.length });
      }
    });

    stage.append(tray.answerRow, tray.pool, checkBtn);
  }

  showSection();
}

// ---------- sort ----------
// One source at a time; each placement is marked immediately.

function renderSort(question, mount, { onResult, onStep }) {
  mount.append(promptBlock(question));
  mount.append(el('p', 'build-hint', 'Tap the section each source belongs in.'));

  const stage = el('div', 'sort-stage');
  mount.append(stage);

  const items = shuffle(question.items);
  let index = 0;
  let earned = 0;

  function showItem() {
    stage.replaceChildren();
    const item = items[index];

    stage.append(el('p', 'sort-count', `Source ${index + 1} of ${items.length}`));
    stage.append(el('p', 'q-citation', renderRich(item.text)));

    const list = el('div', 'options');
    const buttons = question.buckets.map((bucket) => {
      const btn = el('button', 'option', renderRich(bucket));
      btn.type = 'button';
      btn.addEventListener('click', () => {
        buttons.forEach((b) => (b.disabled = true));
        const correct = bucket === item.bucket;
        if (correct) earned += 1;
        onStep?.(index + 1, items.length);
        btn.classList.add(correct ? 'option-correct' : 'option-wrong');
        if (!correct) {
          buttons[question.buckets.indexOf(item.bucket)].classList.add('option-reveal');
        }

        const note = el(
          'div',
          `sort-note ${correct ? 'feedback-correct' : 'feedback-wrong'}`,
          correct
            ? renderRich(item.explain ?? randomPraise())
            : renderRich(item.explain ?? `This one belongs in ${item.bucket}.`)
        );
        note.setAttribute('role', 'status');
        stage.append(note);

        if (index + 1 < items.length) {
          const next = el('button', 'btn', 'Next source');
          next.type = 'button';
          next.addEventListener('click', () => {
            index += 1;
            showItem();
          });
          stage.append(next);
        } else {
          mount.append(
            feedbackPanel({
              correct: earned === items.length,
              heading: `That's all ${items.length} sorted - ${earned} of ${items.length} correct.`,
              question,
            })
          );
          onResult({ earned, max: items.length });
        }
      });
      list.append(btn);
      return btn;
    });
    stage.append(list);
  }

  showItem();
}
