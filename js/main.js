// Entry point: loads content, keeps hold of progress, and routes between
// the home screen, module screens, levels, the final quiz and the
// certificate. Views are pushed into browser history, so the back button
// (and swipe-back on a phone) moves within the game instead of leaving it.

import { loadRegistry, loadModule, loadJSON } from './data.js';
import { loadProgress, resetAllProgress } from './state.js';
import { renderHome, renderModule } from './home.js';
import { runLevel } from './engine.js';
import { renderCertificate } from './certificate.js';
import { confirmModal } from './modal.js';
import { el, shuffle, focusView } from './format.js';

const mount = document.getElementById('app');

init().catch((err) => {
  mount.replaceChildren(
    el('p', 'load-error', 'Something went wrong loading the game. Please refresh to try again.')
  );
  console.error(err);
});

async function init() {
  const registry = await loadRegistry();

  // Load content for every playable module up front (a handful of small
  // JSON files, cached by the loader).
  const readyEntries = [
    registry.start,
    ...registry.strands.flatMap((s) => [
      ...s.modules,
      ...(s.more?.modules ?? []),
    ]),
  ].filter((m) => m.status === 'ready');

  const moduleData = new Map();
  const entryById = new Map();
  for (const entry of readyEntries) {
    moduleData.set(entry.id, await loadModule(entry));
    entryById.set(entry.id, entry);
  }

  // Index levels and questions for routing and the final quiz.
  const levelById = new Map();
  const levelOwner = new Map(); // level id -> its module entry
  const questionById = new Map();
  for (const entry of readyEntries) {
    for (const level of moduleData.get(entry.id).levels) {
      levelById.set(level.id, level);
      levelOwner.set(level.id, entry);
      for (const q of level.questions) questionById.set(q.id, q);
    }
  }

  // After finishing a level: if its module has a later level still to do,
  // return to that module's screen so the next piece is right there;
  // otherwise (last level, single-level module, or Foundations) go home.
  function afterLevel(levelId) {
    const owner = levelOwner.get(levelId);
    if (owner && owner.id !== registry.start.id) {
      const levels = moduleData.get(owner.id).levels;
      const idx = levels.findIndex((l) => l.id === levelId);
      if (idx > -1 && idx < levels.length - 1) {
        return navigate({ view: 'module', id: owner.id });
      }
    }
    return navigate({ view: 'home' });
  }

  const quizSpec = registry.capstone ? await loadJSON(registry.capstone.dataFile) : null;
  const progress = loadProgress();

  // ----- routing -----

  function navigate(state) {
    history.pushState(state, '');
    render(state);
  }

  function render(state) {
    window.scrollTo(0, 0);
    switch (state?.view) {
      case 'module': {
        const entry = entryById.get(state.id);
        if (!entry) return render({ view: 'home' });
        renderModule({
          moduleEntry: entry,
          moduleData: moduleData.get(entry.id),
          progress,
          mount,
          onPlayLevel: (level) => navigate({ view: 'level', id: level.id }),
          onBack: () => history.back(),
        });
        focusView(mount);
        return;
      }
      case 'level': {
        const level = levelById.get(state.id);
        if (!level) return render({ view: 'home' });
        // The engine renders and manages focus for each of its own screens.
        runLevel({
          level,
          progress,
          mount,
          onExit: () => history.back(),
          onDone: () => afterLevel(level.id),
        });
        return;
      }
      case 'quiz': {
        startQuiz();
        return;
      }
      case 'certificate': {
        if (!progress.capstone?.passed) return render({ view: 'home' });
        renderCertificate({ registry, record: progress.capstone, mount, onBack: () => history.back() });
        focusView(mount);
        return;
      }
      default:
        renderHome({
          registry,
          moduleData,
          progress,
          mount,
          onPlayLevel: (level) => navigate({ view: 'level', id: level.id }),
          onOpenModule: (entry) => navigate({ view: 'module', id: entry.id }),
          onStartQuiz: () => navigate({ view: 'quiz' }),
          onViewCertificate: () => navigate({ view: 'certificate' }),
          onReset: resetProgress,
        });
        focusView(mount);
    }
  }

  async function resetProgress() {
    const ok = await confirmModal({
      title: 'Reset all progress?',
      body: 'This clears every completed level, your quiz result and your certificate on this device. It cannot be undone.',
      confirmLabel: 'Yes, reset everything',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (ok) {
      resetAllProgress();
      window.location.reload();
    }
  }

  window.addEventListener('popstate', (e) => render(e.state ?? { view: 'home' }));

  // The final quiz: a random selection from a pool of existing questions,
  // served with their rule cards stripped (it is a test, not a lesson).
  function startQuiz() {
    const questions = shuffle(quizSpec.pool)
      .slice(0, quizSpec.pick)
      .map((id) => {
        const q = { ...questionById.get(id) };
        delete q.teach;
        return q;
      });
    runLevel({
      level: {
        id: quizSpec.id,
        title: registry.capstone.title,
        intro: quizSpec.intro,
        questions,
      },
      progress,
      mount,
      onExit: () => history.back(),
      onDone: () => navigate({ view: 'home' }),
      quiz: {
        passMark: quizSpec.pass,
        onPass: () => navigate({ view: 'certificate' }),
        onRetry: () => render({ view: 'quiz' }), // same history entry, fresh questions
      },
    });
  }

  // ----- initial view -----
  // Always open on the home screen. A returning student who was mid-level
  // was previously dropped straight back into a question with no context,
  // which was disorienting. Their checkpoint still resumes the level when
  // they choose to re-enter it from home.
  history.replaceState({ view: 'home' }, '');
  render({ view: 'home' });
}
