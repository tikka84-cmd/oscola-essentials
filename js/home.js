// The home screen. Staged reveal: until Foundations is finished it is the
// one big obvious thing to do; the two strands sit quietly beneath and come
// forward once the basics are in place. Nothing is ever hard-locked.

import { el, renderRich } from './format.js';
import { isLevelCompleted, levelRecord, resetAllProgress } from './state.js';

export function renderHome({ registry, startModule, progress, mount, onPlayLevel }) {
  mount.replaceChildren();

  const view = el('section', 'home');

  // ----- header -----
  const head = el('header', 'home-header');
  head.append(
    el('h1', 'home-title', renderRich(registry.appTitle)),
    el('p', 'home-tagline', renderRich(registry.tagline))
  );
  const guideLink = el('a', 'guide-link', 'Open the OSCOLA Quick Guide ↗');
  guideLink.href = registry.guideUrl;
  guideLink.target = '_blank';
  guideLink.rel = 'noopener';
  head.append(guideLink);
  view.append(head);

  // ----- foundations hero -----
  const levels = startModule.levels;
  const done = levels.filter((lv) => isLevelCompleted(progress, lv.id)).length;
  const foundationsComplete = done === levels.length;

  const hero = el('div', `card hero ${foundationsComplete ? 'hero-done' : ''}`);
  hero.append(
    el('p', 'card-kicker', foundationsComplete ? 'Foundations complete ✓' : 'Start here'),
    el('h2', 'card-title', renderRich(startModule.title)),
    el('p', 'card-blurb', renderRich(registry.start.blurb))
  );

  const levelList = el('div', 'level-list');
  for (const lv of levels) {
    const rec = levelRecord(progress, lv.id);
    const row = el('button', `level-row ${rec?.completed ? 'level-done' : ''}`);
    row.type = 'button';
    row.append(
      el('span', 'level-row-title', renderRich(lv.title)),
      el(
        'span',
        'level-row-status',
        rec?.completed ? `✓ ${rec.best}/${rec.total}` : `${lv.questions.length} questions · ~3 min`
      )
    );
    row.addEventListener('click', () => onPlayLevel(lv));
    levelList.append(row);
  }
  hero.append(levelList);
  view.append(hero);

  // ----- strands -----
  const strandsWrap = el('div', `strands ${foundationsComplete ? '' : 'strands-quiet'}`);
  if (!foundationsComplete) {
    strandsWrap.append(
      el('p', 'strands-note', 'Then two skills, side by side — dip into either, in any order.')
    );
  }

  for (const strand of registry.strands) {
    const section = el('section', 'strand');
    section.append(
      el('h3', 'strand-title', renderRich(strand.title)),
      el('p', 'strand-blurb', renderRich(strand.blurb))
    );

    const grid = el('div', 'module-grid');
    for (const mod of strand.modules) {
      grid.append(moduleCard(mod));
    }
    section.append(grid);

    if (strand.more) {
      const details = el('details', 'more');
      const summary = el('summary', 'more-summary', renderRich(strand.more.title));
      details.append(summary);
      details.append(el('p', 'strand-blurb', renderRich(strand.more.blurb)));
      const moreGrid = el('div', 'module-grid');
      for (const mod of strand.more.modules) {
        moreGrid.append(moduleCard(mod));
      }
      details.append(moreGrid);
      section.append(details);
    }

    strandsWrap.append(section);
  }
  view.append(strandsWrap);

  // ----- footer -----
  const footer = el(
    'footer',
    'home-footer',
    'Progress saves automatically in this browser. Based on the University of Liverpool OSCOLA Quick Guide (5th edition). '
  );
  const reset = el('button', 'reset-link', 'Reset progress');
  reset.type = 'button';
  reset.addEventListener('click', () => {
    if (confirm('Start again from scratch? All progress will be cleared.')) {
      resetAllProgress();
      window.location.reload();
    }
  });
  footer.append(reset);
  view.append(footer);

  mount.append(view);

  function moduleCard(mod) {
    const ready = mod.status === 'ready';
    const card = el('div', `card module-card ${ready ? '' : 'module-soon'}`);
    card.append(el('h4', 'card-title', renderRich(mod.title)));
    if (mod.blurb) card.append(el('p', 'card-blurb', renderRich(mod.blurb)));
    if (!ready) card.append(el('span', 'badge', 'Coming soon'));
    return card;
  }
}
