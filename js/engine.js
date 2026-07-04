// Runs one level: intro cards, then questions with immediate feedback,
// then a short results screen. Progress is checkpointed after every answer.

import { el, renderRich } from './format.js';
import { renderQuestion, maxPoints } from './questions.js';
import { saveCheckpoint, takeCheckpoint, clearCheckpoint, recordLevelResult } from './state.js';

export function runLevel({ level, progress, mount, onExit }) {
  const total = level.questions.reduce((sum, q) => sum + maxPoints(q), 0);
  const checkpoint = takeCheckpoint(progress, level.id);

  if (checkpoint && checkpoint.index > 0 && checkpoint.index < level.questions.length) {
    showQuestion(checkpoint.index, checkpoint.earned);
  } else {
    showIntro(0);
  }

  // ----- intro cards -----

  function showIntro(cardIndex) {
    const cards = level.intro ?? [];
    if (cardIndex >= cards.length) {
      showQuestion(0, 0);
      return;
    }
    mount.replaceChildren();
    const card = cards[cardIndex];
    const view = el('section', 'level-view');
    view.append(header(`${level.title}`, cardIndex, cards.length, 'intro'));

    const intro = el('div', 'intro-card');
    if (card.title) intro.append(el('h2', 'intro-title', renderRich(card.title)));
    intro.append(el('p', 'intro-body', renderRich(card.body)));
    if (card.example) intro.append(el('p', 'q-citation', renderRich(card.example)));
    view.append(intro);

    const next = el('button', 'btn btn-primary', cardIndex + 1 < cards.length ? 'Next' : 'Let’s go');
    next.type = 'button';
    next.addEventListener('click', () => showIntro(cardIndex + 1));
    view.append(next);

    mount.replaceChildren(view);
  }

  // ----- questions -----

  function showQuestion(index, earned) {
    mount.replaceChildren();
    const question = level.questions[index];
    const view = el('section', 'level-view');
    view.append(header(level.title, index, level.questions.length, 'questions'));

    const qMount = el('div', 'question');
    view.append(qMount);

    renderQuestion(question, qMount, {
      onResult: ({ earned: got }) => {
        const runningTotal = earned + got;
        const nextIndex = index + 1;
        if (nextIndex < level.questions.length) {
          saveCheckpoint(progress, level.id, nextIndex, runningTotal);
          const next = el('button', 'btn btn-primary', 'Next');
          next.type = 'button';
          next.addEventListener('click', () => showQuestion(nextIndex, runningTotal));
          view.append(next);
        } else {
          recordLevelResult(progress, level.id, runningTotal, total);
          const finish = el('button', 'btn btn-primary', 'Finish');
          finish.type = 'button';
          finish.addEventListener('click', () => showResults(runningTotal));
          view.append(finish);
        }
      },
    });

    mount.replaceChildren(view);
  }

  // ----- results -----

  function showResults(earned) {
    mount.replaceChildren();
    const view = el('section', 'level-view results');

    const share = earned / total;
    let headline;
    if (share === 1) headline = 'Perfect. Every single one.';
    else if (share >= 0.75) headline = 'Strong work.';
    else if (share >= 0.5) headline = 'Good going — it’s sinking in.';
    else headline = 'That’s the hard first pass done.';

    view.append(
      el('p', 'results-kicker', 'Level complete'),
      el('h2', 'results-headline', headline),
      el('p', 'results-score', `${earned} of ${total}`),
      el(
        'p',
        'results-note',
        share === 1
          ? 'Your progress is saved.'
          : 'Your progress is saved. Replaying a level is a great way to lock it in.'
      )
    );

    const again = el('button', 'btn', 'Play again');
    again.type = 'button';
    again.addEventListener('click', () => showIntro(0));

    const home = el('button', 'btn btn-primary', 'Back to home');
    home.type = 'button';
    home.addEventListener('click', onExit);

    const row = el('div', 'btn-row');
    row.append(again, home);
    view.append(row);

    mount.replaceChildren(view);
  }

  // ----- chrome -----

  function header(title, step, steps, phase) {
    const head = el('div', 'level-header');

    const back = el('button', 'btn-quiet', '‹ Home');
    back.type = 'button';
    back.title = 'Back to home — your progress is saved';
    back.addEventListener('click', onExit);

    const restart = el('button', 'btn-quiet', '↺');
    restart.type = 'button';
    restart.title = 'Restart this level from the beginning';
    restart.setAttribute('aria-label', 'Restart this level');
    restart.addEventListener('click', () => {
      clearCheckpoint(progress);
      showIntro(0);
    });

    const label = el('span', 'level-title', renderRich(title));

    const bar = el('div', 'progress-track');
    const fill = el('div', 'progress-fill');
    // Intro cards fill the first sliver; questions fill the rest.
    const ratio = phase === 'intro' ? 0.05 : (step + 0.0) / steps;
    fill.style.width = `${Math.round(ratio * 100)}%`;
    bar.append(fill);

    head.append(back, restart, label, bar);
    return head;
  }
}
