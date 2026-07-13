// Runs one level: intro cards, then questions with immediate feedback,
// then a short results screen. Progress is checkpointed after every answer.

import { el, renderRich, focusView } from './format.js';
import { renderQuestion, maxPoints, footnotePanel } from './questions.js';
import {
  saveCheckpoint,
  takeCheckpoint,
  clearCheckpoint,
  recordLevelResult,
  recordQuizResult,
} from './state.js';

// Pass a `quiz` option ({ passMark, onPass, onRetry }) to run a level as the
// final quiz: no checkpoints, pass/fail results, and no completion record -
// only the quiz result is stored.
// onExit = leaving mid-level (goes back where you came from);
// onDone = finishing the level (goes home, so nobody lands on a menu screen).
export function runLevel({ level, progress, mount, onExit, onDone, quiz }) {
  const finish = onDone ?? onExit;
  const total = level.questions.reduce((sum, q) => sum + maxPoints(q), 0);
  const checkpoint = quiz ? null : takeCheckpoint(progress, level.id, total);

  // Whether the recap tab is expanded - remembered across questions so it
  // stays as the student left it.
  let recapOpen = false;

  if (checkpoint && checkpoint.index > 0 && checkpoint.index < level.questions.length) {
    showQuestion(checkpoint.index, checkpoint.earned);
  } else {
    showIntro(0);
  }

  // ----- intro cards -----

  function introCard(card) {
    const intro = el('div', 'intro-card');
    intro.append(el('p', 'intro-kicker', 'Worth knowing'));
    if (card.title) intro.append(el('h2', 'intro-title', renderRich(card.title)));
    intro.append(el('p', 'intro-body', renderRich(card.body)));
    // Optional bullet points: short, scannable facts instead of dense prose.
    if (card.bullets?.length) {
      const points = el('ul', 'card-points');
      for (const item of card.bullets) points.append(el('li', null, renderRich(item)));
      intro.append(points);
    }
    if (card.example) intro.append(el('p', 'q-citation', renderRich(card.example)));
    if (card.footnotes?.length) intro.append(footnotePanel(card.footnotes));
    // Optional visual ladder, e.g. the hierarchy of law report authority.
    if (card.list?.length) {
      const ladder = el('div', 'ladder');
      if (card.listLabels?.top) ladder.append(el('p', 'ladder-label', renderRich(card.listLabels.top)));
      card.list.forEach((item, i) => {
        const rung = el('div', 'ladder-rung', renderRich(item));
        rung.style.setProperty('--rung', i);
        ladder.append(rung);
      });
      if (card.listLabels?.bottom) ladder.append(el('p', 'ladder-label', renderRich(card.listLabels.bottom)));
      intro.append(ladder);
    }
    return intro;
  }

  function showIntro(cardIndex) {
    const cards = level.intro ?? [];
    if (cardIndex >= cards.length) {
      showQuestion(0, 0);
      return;
    }
    mount.replaceChildren();
    const view = el('section', 'level-view');
    view.append(header('intro', 0));
    view.append(introCard(cards[cardIndex]));

    const nav = el('div', 'intro-nav');
    if (cardIndex > 0) {
      const prev = el('button', 'btn', '‹ Previous');
      prev.type = 'button';
      prev.addEventListener('click', () => showIntro(cardIndex - 1));
      nav.append(prev);
    }
    const next = el('button', 'btn btn-primary', cardIndex + 1 < cards.length ? 'Next' : 'Let’s go');
    next.type = 'button';
    next.addEventListener('click', () => showIntro(cardIndex + 1));
    nav.append(next);
    view.append(nav);

    mount.replaceChildren(view);
    focusView(mount);
  }

  // ----- recap tab: the level's cards, minimised at the top of the
  // questions so they can be reopened at any point -----

  function recapBar() {
    const wrap = el('div', `recap ${recapOpen ? 'recap-open' : ''}`);

    const bar = el('button', 'recap-bar');
    bar.type = 'button';
    bar.setAttribute('aria-expanded', String(recapOpen));
    bar.append(
      el('span', 'recap-label', '📖 Recap the rules for this level'),
      el('span', 'recap-toggle', recapOpen ? 'Minimise ▲' : 'Show ▾')
    );
    bar.addEventListener('click', () => {
      recapOpen = !recapOpen;
      wrap.replaceWith(recapBar());
    });
    wrap.append(bar);

    if (recapOpen) {
      const body = el('div', 'recap-body');
      for (const card of level.intro ?? []) body.append(introCard(card));
      wrap.append(body);
    }
    return wrap;
  }

  // ----- questions -----

  function showQuestion(index, earned) {
    mount.replaceChildren();
    const question = level.questions[index];
    const steps = level.questions.length;
    const view = el('section', 'level-view');
    view.append(header('questions', index));

    const fill = view.querySelector('.progress-fill');

    // The level's cards, tucked into a tab the student can reopen any time.
    if (level.intro?.length) view.append(recapBar());

    const qMount = el('div', 'question');
    qMount.dataset.qid = question.id;
    qMount.dataset.focus = ''; // focus lands here on each new question
    view.append(qMount);

    renderQuestion(question, qMount, {
      // Sort questions nudge the bar forward as each source is placed, so
      // a multi-part question never looks like a stalled level.
      onStep: (done, of) => {
        fill.style.width = `${Math.round(((index + done / of) / steps) * 100)}%`;
      },
      onResult: ({ earned: got }) => {
        const runningTotal = earned + got;
        const nextIndex = index + 1;
        fill.style.width = `${Math.round((nextIndex / steps) * 100)}%`;
        if (nextIndex < level.questions.length) {
          if (!quiz) saveCheckpoint(progress, level.id, nextIndex, runningTotal, total);
          const next = el('button', 'btn btn-primary', 'Next');
          next.type = 'button';
          next.addEventListener('click', () => showQuestion(nextIndex, runningTotal));
          view.append(next);
        } else {
          if (quiz) {
            recordQuizResult(progress, runningTotal, total, quiz.passMark);
          } else {
            recordLevelResult(progress, level.id, runningTotal, total);
          }
          const finish = el('button', 'btn btn-primary', 'Finish');
          finish.type = 'button';
          finish.addEventListener('click', () =>
            quiz ? showQuizResults(runningTotal) : showResults(runningTotal)
          );
          view.append(finish);
        }
      },
    });

    mount.replaceChildren(view);
    focusView(mount);
  }

  // ----- results -----

  function showResults(earned) {
    mount.replaceChildren();
    const view = el('section', 'level-view results');

    const share = earned / total;
    let headline;
    if (share === 1) headline = 'Perfect. Every single one.';
    else if (share >= 0.75) headline = 'Strong work.';
    else if (share >= 0.5) headline = 'Good going - it’s sinking in.';
    else headline = 'That’s the hard first pass done.';

    view.append(
      el('p', 'results-kicker', 'Level complete'),
      el('h2', 'results-headline', headline),
      el('p', 'results-score', `${earned} of ${total}`),
      el('p', 'results-sub', 'answers correct'),
      el(
        'p',
        'results-note',
        share === 1
          ? 'Your progress is saved.'
          : 'Your progress is saved. Replaying a level is a great way to lock it in.'
      )
    );

    // Optional signpost: where the depth lives when the student needs it.
    if (level.outro) {
      view.append(el('p', 'results-outro', renderRich(level.outro)));
    }

    const again = el('button', 'btn', 'Play again');
    again.type = 'button';
    again.addEventListener('click', () => showIntro(0));

    const done = el('button', 'btn btn-primary', 'Done');
    done.type = 'button';
    done.addEventListener('click', finish);

    const row = el('div', 'btn-row');
    row.append(again, done);
    view.append(row);

    mount.replaceChildren(view);
    focusView(mount);
  }

  // ----- quiz results: pass or try again -----

  function showQuizResults(earned) {
    mount.replaceChildren();
    const view = el('section', 'level-view results');
    const passed = earned >= quiz.passMark;

    view.append(
      el('p', 'results-kicker', 'The final quiz'),
      el(
        'h2',
        'results-headline',
        passed ? 'Passed - certificate unlocked!' : 'Not this time.'
      ),
      el('p', 'results-score', `${earned} of ${total}`),
      el('p', 'results-sub', `answers correct · ${quiz.passMark} needed to pass`),
      el(
        'p',
        'results-note',
        passed
          ? 'Every source type, one quiz - you have earned this.'
          : 'No penalty for another go. Every retry is revision, and the questions change.'
      )
    );

    const row = el('div', 'btn-row');
    if (passed) {
      const cert = el('button', 'btn btn-primary', 'Get your certificate');
      cert.type = 'button';
      cert.addEventListener('click', quiz.onPass);
      const home = el('button', 'btn', 'Back to home');
      home.type = 'button';
      home.addEventListener('click', finish);
      row.append(cert, home);
    } else {
      const retry = el('button', 'btn btn-primary', 'Try again');
      retry.type = 'button';
      retry.addEventListener('click', quiz.onRetry);
      const home = el('button', 'btn', 'Back to home');
      home.type = 'button';
      home.addEventListener('click', finish);
      row.append(retry, home);
    }
    view.append(row);

    mount.replaceChildren(view);
    focusView(mount);
  }

  // ----- chrome -----

  function header(phase, step) {
    const steps = level.questions.length;
    const head = el('div', 'level-header');

    const back = el('button', 'btn-quiet', '‹ Back');
    back.type = 'button';
    back.title = 'Leave the level - your progress is saved';
    back.addEventListener('click', onExit);

    const restart = el('button', 'btn-quiet', '↺');
    restart.type = 'button';
    restart.title = quiz
      ? 'Start again with a fresh set of questions'
      : 'Restart this level from the beginning';
    restart.setAttribute('aria-label', 'Restart');
    restart.addEventListener('click', () => {
      if (quiz) {
        quiz.onRetry();
      } else {
        clearCheckpoint(progress);
        showIntro(0);
      }
    });

    head.append(back, restart);

    const label = el('span', 'level-title', renderRich(level.title));

    // Decorative: the "X of Y" counter beside it carries the same info to
    // screen readers, so the bar itself is hidden from them.
    const bar = el('div', 'progress-track');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('div', 'progress-fill');
    const ratio = phase === 'intro' ? 0.04 : step / steps;
    fill.style.width = `${Math.round(ratio * 100)}%`;
    bar.append(fill);

    // Always-visible counter, so a multi-part question (e.g. sorting six
    // sources) can never be mistaken for the length of the level.
    const counter = el(
      'span',
      'level-counter',
      phase === 'intro' ? `${steps} questions` : `${step + 1} of ${steps}`
    );

    head.append(label, bar, counter);
    return head;
  }
}
