// The home screen and the module screen. Staged reveal: until Foundations
// is finished it is the one big obvious thing to do; the two strands sit
// quietly beneath and come forward once the basics are in place. Nothing
// is ever hard-locked.

import { el, renderRich } from './format.js';
import { maxPoints } from './questions.js';
import { isLevelCompleted, levelRecord } from './state.js';

function levelTotal(level) {
  return level.questions.reduce((sum, q) => sum + maxPoints(q), 0);
}

// One tappable row per level, with an honest completion state. A best
// score is only shown while it still matches the level's current content.
function levelRow(level, progress, onPlayLevel) {
  const rec = levelRecord(progress, level.id);
  const row = el('button', `level-row ${rec?.completed ? 'level-done' : ''}`);
  row.type = 'button';

  let status;
  if (rec?.completed) {
    status = rec.total === levelTotal(level) ? `✓ ${rec.best}/${rec.total}` : '✓';
  } else {
    status = `${level.questions.length} questions · ~3 min`;
  }

  row.append(
    el('span', 'level-row-title', renderRich(level.title)),
    el('span', 'level-row-status', status)
  );
  row.addEventListener('click', () => onPlayLevel(level));
  return row;
}

export function renderHome({
  registry,
  moduleData,
  progress,
  mount,
  onPlayLevel,
  onOpenModule,
  onStartQuiz,
  onViewCertificate,
  onReset,
}) {
  mount.replaceChildren();

  const view = el('section', 'home');

  // ----- top bar: reset progress, always reachable once there is any -----
  const hasProgress =
    Object.keys(progress.levels).length > 0 || progress.inProgress || progress.capstone;
  if (hasProgress) {
    const topbar = el('div', 'home-topbar');
    const reset = el('button', 'reset-btn', '↺ Reset progress');
    reset.type = 'button';
    reset.addEventListener('click', onReset);
    topbar.append(reset);
    view.append(topbar);
  }

  // ----- header -----
  const head = el('header', 'home-header');
  head.append(
    el('h1', 'home-title', renderRich(registry.appTitle)),
    el('p', 'home-tagline', renderRich(registry.tagline))
  );
  if (registry.capstone) {
    head.append(
      el('p', 'home-cert-hint', renderRich('Finish every level to unlock your certificate.'))
    );
  }
  head.append(
    el(
      'p',
      'home-attribution',
      renderRich(
        `Based on the [University of Liverpool OSCOLA Quick Guide](${registry.guideUrl}) (5th edition).`
      )
    )
  );
  view.append(head);

  // ----- foundations hero -----
  const startModule = moduleData.get(registry.start.id);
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
    levelList.append(levelRow(lv, progress, onPlayLevel));
  }
  hero.append(levelList);
  view.append(hero);

  // ----- strands -----
  const strandsWrap = el('div', `strands ${foundationsComplete ? '' : 'strands-quiet'}`);
  if (!foundationsComplete) {
    strandsWrap.append(
      el('p', 'strands-note', 'Then two skills, side by side - dip into either, in any order.')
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

  // ----- beyond the basics: where the rest of OSCOLA lives -----
  // Kept above the capstone so a student scrolling down to the final quiz
  // passes this signpost on the way - the certificate hint at the top of
  // the page is what makes sure the quiz itself is not missed.
  const beyond = el('div', 'card signpost');
  beyond.append(
    el('p', 'card-kicker', 'Beyond the basics'),
    el(
      'p',
      'card-blurb',
      'This covers the sources you’ll reach for most as you find your feet. For everything else, such as EU and international sources, official publications and media, the guides below have the recipes.'
    )
  );
  const links = el('div', 'signpost-links');
  const addLink = (label, url) => {
    if (!url) return;
    const a = el('a', 'guide-link', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    links.append(a);
  };
  addLink('Liverpool OSCOLA guide ↗', registry.fullGuideUrl);
  addLink('OSCOLA Quick Guide ↗', registry.guideUrl);
  addLink('OSCOLA 5th ed (PDF) ↗', registry.oscolaPdfUrl);
  beyond.append(links);
  view.append(beyond);

  // ----- capstone: the final quiz and certificate (kept last) -----
  if (registry.capstone) {
    const allLevels = [...moduleData.values()].flatMap((m) => m.levels);
    const doneLevels = allLevels.filter((lv) => isLevelCompleted(progress, lv.id)).length;
    const unlocked = doneLevels === allLevels.length;
    const quizRecord = progress.capstone;

    const card = el(
      'div',
      `card capstone ${quizRecord?.passed ? 'capstone-passed' : unlocked ? 'capstone-open' : 'capstone-locked'}`
    );

    if (quizRecord?.passed) {
      card.append(
        el('p', 'card-kicker', 'Certificate earned ✓'),
        el('h3', 'card-title', renderRich(registry.capstone.title)),
        el('p', 'card-blurb', `Best score: ${quizRecord.best}/${quizRecord.total}. Your certificate is ready whenever you need it.`)
      );
      const row = el('div', 'btn-row btn-row-left');
      const view_ = el('button', 'btn btn-primary', 'View certificate');
      view_.type = 'button';
      view_.addEventListener('click', onViewCertificate);
      const retake = el('button', 'btn', 'Retake the quiz');
      retake.type = 'button';
      retake.addEventListener('click', onStartQuiz);
      row.append(view_, retake);
      card.append(row);
    } else if (unlocked) {
      card.append(
        el('p', 'card-kicker', 'Unlocked - the finish line'),
        el('h3', 'card-title', renderRich(registry.capstone.title)),
        el('p', 'card-blurb', renderRich(registry.capstone.blurb))
      );
      const start = el('button', 'btn btn-primary', 'Start the final quiz');
      start.type = 'button';
      start.addEventListener('click', onStartQuiz);
      card.append(start);
    } else {
      card.append(
        el('p', 'card-kicker', 'The finish line'),
        el('h3', 'card-title', renderRich(registry.capstone.title)),
        el(
          'p',
          'card-blurb',
          `${renderRich(registry.capstone.blurb)} Unlocks when every level is complete - ${doneLevels} of ${allLevels.length} done.`
        )
      );
      const track = el('div', 'progress-track');
      track.setAttribute('aria-hidden', 'true'); // "X of N done" is in the blurb
      const fill = el('div', 'progress-fill');
      fill.style.width = `${Math.round((doneLevels / allLevels.length) * 100)}%`;
      track.append(fill);
      card.append(track);
    }

    view.append(card);
  }

  // ----- footer -----
  view.append(
    el('footer', 'home-footer', 'Progress saves automatically in this browser, on this device.')
  );

  mount.append(view);

  function moduleCard(mod) {
    const ready = mod.status === 'ready';

    if (!ready) {
      const card = el('div', 'card module-card module-soon');
      card.append(el('h4', 'card-title', renderRich(mod.title)));
      if (mod.blurb) card.append(el('p', 'card-blurb', renderRich(mod.blurb)));
      card.append(el('span', 'badge', 'Coming soon'));
      return card;
    }

    const data = moduleData.get(mod.id);
    const single = data.levels.length === 1;
    const doneCount = data.levels.filter((lv) => isLevelCompleted(progress, lv.id)).length;
    const card = el('button', 'card module-card module-ready');
    card.type = 'button';
    card.append(el('h4', 'card-title', renderRich(mod.title)));
    if (mod.blurb) card.append(el('p', 'card-blurb', renderRich(mod.blurb)));
    card.append(
      el(
        'span',
        `module-progress ${doneCount === data.levels.length ? 'module-progress-done' : ''}`,
        doneCount === data.levels.length
          ? single
            ? 'Complete ✓'
            : 'All levels complete ✓'
          : single
            ? `${data.levels[0].questions.length} questions · ~3 min`
            : `${doneCount}/${data.levels.length} levels`
      )
    );
    // Single-level modules skip the menu screen and go straight into play.
    card.addEventListener('click', () =>
      single ? onPlayLevel(data.levels[0]) : onOpenModule(mod)
    );
    return card;
  }
}

// ----- module screen: one module's levels -----

export function renderModule({ moduleEntry, moduleData, progress, mount, onPlayLevel, onBack }) {
  mount.replaceChildren();
  const view = el('section', 'module-view');

  const back = el('button', 'btn-quiet', '‹ Home');
  back.type = 'button';
  back.addEventListener('click', onBack);
  view.append(back);

  view.append(
    el('h2', 'module-title', renderRich(moduleData.title)),
    el('p', 'card-blurb', renderRich(moduleEntry.blurb ?? ''))
  );

  const levelList = el('div', 'level-list');
  for (const lv of moduleData.levels) {
    levelList.append(levelRow(lv, progress, onPlayLevel));
  }
  view.append(levelList);

  mount.append(view);
}
