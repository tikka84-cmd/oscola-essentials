// Entry point: loads content, keeps hold of progress, and switches between
// the home screen, a module screen and a running level.

import { loadRegistry, loadModule, loadJSON } from './data.js';
import { loadProgress } from './state.js';
import { maxPoints } from './questions.js';
import { renderHome, renderModule } from './home.js';
import { runLevel } from './engine.js';
import { renderCertificate } from './certificate.js';
import { el, shuffle } from './format.js';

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
  for (const entry of readyEntries) {
    moduleData.set(entry.id, await loadModule(entry));
  }

  const progress = loadProgress();

  // The final quiz: a random selection from a pool of existing questions,
  // served with their rule cards stripped (it is a test, not a lesson).
  const quizSpec = registry.capstone ? await loadJSON(registry.capstone.dataFile) : null;
  const questionById = new Map();
  for (const data of moduleData.values()) {
    for (const level of data.levels) {
      for (const q of level.questions) questionById.set(q.id, q);
    }
  }

  function startQuiz() {
    window.scrollTo(0, 0);
    const questions = shuffle(quizSpec.pool)
      .slice(0, quizSpec.pick)
      .map((id) => {
        const q = { ...questionById.get(id) };
        delete q.teach;
        return q;
      });
    runLevel({
      level: { id: quizSpec.id, title: registry.capstone.title, questions },
      progress,
      mount,
      onExit: goHome,
      quiz: { passMark: quizSpec.pass, onPass: showCertificate, onRetry: startQuiz },
    });
  }

  function showCertificate() {
    window.scrollTo(0, 0);
    renderCertificate({ registry, record: progress.capstone, mount, onBack: goHome });
  }

  function goHome() {
    window.scrollTo(0, 0);
    renderHome({
      registry,
      moduleData,
      progress,
      mount,
      onPlayLevel: (level) => playLevel(level, goHome),
      onOpenModule: openModule,
      onStartQuiz: startQuiz,
      onViewCertificate: showCertificate,
    });
  }

  function openModule(moduleEntry) {
    window.scrollTo(0, 0);
    renderModule({
      moduleEntry,
      moduleData: moduleData.get(moduleEntry.id),
      progress,
      mount,
      onPlayLevel: (level) => playLevel(level, () => openModule(moduleEntry)),
      onBack: goHome,
    });
  }

  function playLevel(level, onExit) {
    window.scrollTo(0, 0);
    runLevel({ level, progress, mount, onExit });
  }

  // If the student closed the tab mid-level, drop them straight back in —
  // but only if the checkpoint still matches the level's current content.
  const checkpoint = progress.inProgress;
  if (checkpoint) {
    for (const entry of readyEntries) {
      const data = moduleData.get(entry.id);
      const level = data.levels.find((lv) => lv.id === checkpoint.levelId);
      if (level) {
        const total = level.questions.reduce((sum, q) => sum + maxPoints(q), 0);
        if (checkpoint.total === total) {
          const exitTo = entry.id === registry.start.id ? goHome : () => openModule(entry);
          playLevel(level, exitTo);
          return;
        }
        break;
      }
    }
  }
  goHome();
}
