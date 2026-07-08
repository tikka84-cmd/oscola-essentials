// Renders and marks the four question types. Each renderer receives the
// question object from a data file and a callbacks object:
//   onResult({ earned, max }) - fired exactly once, when the question is
//   fully answered and its feedback is on screen.
// Renderers own their inline feedback; the engine owns the Next button.

import { el, renderRich, shuffle } from './format.js';

export function maxPoints(question) {
  return question.type === 'sort' ? question.items.length : 1;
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
// question.fragments is the correct sequence; optional question.distractors.
// Pieces can be tapped (append / send back) or dragged, including dragging
// to reorder within the answer row. The answer order is always read from
// the DOM, so both interactions stay in sync.

function renderBuild(question, mount, { onResult }) {
  mount.append(promptBlock(question));

  if (question.brief?.length) {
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

  const answerRow = el('div', `build-answer ${question.layout === 'vertical' ? 'build-answer-vertical' : ''}`);
  const pool = el('div', 'build-pool');
  const textOf = new Map();
  let checked = false;
  let dragging = null;

  const checkBtn = el('button', 'btn btn-check', 'Check');
  checkBtn.type = 'button';
  checkBtn.disabled = true;

  function refresh() {
    checkBtn.disabled = checked || !answerRow.querySelector('.chip');
  }

  const allChips = shuffle([
    ...question.fragments,
    ...(question.distractors ?? []),
  ]);

  for (const text of allChips) {
    const chip = el('button', 'chip', renderRich(text));
    chip.type = 'button';
    textOf.set(chip, text);
    chip.draggable = true;
    // Section headings (e.g. "Table of Cases") look structural, not like
    // entries, so the pool never reads as one jumbled pile.
    if (question.headings?.includes(text)) chip.classList.add('chip-heading');

    chip.addEventListener('click', () => {
      if (checked) return;
      (chip.parentElement === pool ? answerRow : pool).append(chip);
      refresh();
    });

    chip.addEventListener('dragstart', (e) => {
      if (checked) {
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
      if (dragging && !checked) {
        e.preventDefault();
        zone.classList.add('drop-hover');
      }
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drop-hover'));
    zone.addEventListener('drop', (e) => {
      zone.classList.remove('drop-hover');
      if (!dragging || checked) return;
      e.preventDefault();
      const before = position ? position(e) : null;
      if (before) zone.insertBefore(dragging, before);
      else zone.append(dragging);
      refresh();
    });
  }

  makeDropZone(pool, null);
  makeDropZone(answerRow, (e) =>
    [...answerRow.querySelectorAll('.chip')].find((c) => {
      const r = c.getBoundingClientRect();
      return e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2);
    })
  );

  checkBtn.addEventListener('click', () => {
    checked = true;
    checkBtn.disabled = true;
    const attempt = [...answerRow.querySelectorAll('.chip')].map((c) => textOf.get(c));
    const correct =
      attempt.length === question.fragments.length &&
      attempt.every((text, i) => text === question.fragments[i]);
    answerRow.classList.add(correct ? 'build-correct' : 'build-wrong');
    mount.append(
      feedbackPanel({
        correct,
        body: correct ? null : `The correct order is: ${question.fragments.join(' ')}`,
        question,
      })
    );
    onResult({ earned: correct ? 1 : 0, max: 1 });
  });

  mount.append(
    el(
      'p',
      'build-hint',
      question.hint ?? 'Tap or drag the pieces into order. Tap a placed piece to put it back.'
    ),
    answerRow,
    pool,
    checkBtn
  );
}

// ---------- sort ----------
// One source at a time; each placement is marked immediately.

function renderSort(question, mount, { onResult, onStep }) {
  mount.append(promptBlock(question));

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
