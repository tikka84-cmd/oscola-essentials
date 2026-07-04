// Entry point: loads content, keeps hold of progress, and switches between
// the home screen and a running level.

import { loadRegistry, loadModule } from './data.js';
import { loadProgress } from './state.js';
import { renderHome } from './home.js';
import { runLevel } from './engine.js';
import { el } from './format.js';

const mount = document.getElementById('app');

init().catch((err) => {
  mount.replaceChildren(
    el('p', 'load-error', 'Something went wrong loading the game. Please refresh to try again.')
  );
  console.error(err);
});

async function init() {
  const registry = await loadRegistry();
  const startModule = await loadModule(registry.start);
  const progress = loadProgress();

  function goHome() {
    window.scrollTo(0, 0);
    renderHome({ registry, startModule, progress, mount, onPlayLevel: playLevel });
  }

  function playLevel(level) {
    window.scrollTo(0, 0);
    runLevel({ level, progress, mount, onExit: goHome });
  }

  // If the student closed the tab mid-level, drop them straight back in.
  const checkpoint = progress.inProgress;
  const resumeLevel =
    checkpoint && startModule.levels.find((lv) => lv.id === checkpoint.levelId);
  if (resumeLevel) {
    playLevel(resumeLevel);
  } else {
    goHome();
  }
}
