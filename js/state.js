// Progress persistence. Saved to localStorage after every answer, so a
// student can close the tab at any moment and lose nothing. No accounts,
// no server, nothing personal stored.

const KEY = 'cite-right-progress-v1';

function emptyProgress() {
  return { levels: {}, inProgress: null };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw);
    return {
      levels: parsed.levels ?? {},
      inProgress: parsed.inProgress ?? null,
    };
  } catch {
    return emptyProgress();
  }
}

function save(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable (private browsing quotas etc.) — play on without saving.
  }
}

export function levelRecord(progress, levelId) {
  return progress.levels[levelId] ?? null;
}

export function isLevelCompleted(progress, levelId) {
  return Boolean(levelRecord(progress, levelId)?.completed);
}

// Called after every answered question so mid-level progress survives.
export function saveCheckpoint(progress, levelId, index, earned) {
  progress.inProgress = { levelId, index, earned };
  save(progress);
}

export function takeCheckpoint(progress, levelId) {
  const cp = progress.inProgress;
  return cp && cp.levelId === levelId ? cp : null;
}

export function clearCheckpoint(progress) {
  progress.inProgress = null;
  save(progress);
}

export function resetAllProgress() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to do — storage was unavailable anyway.
  }
}

export function recordLevelResult(progress, levelId, earned, total) {
  const existing = progress.levels[levelId];
  const best = existing ? Math.max(existing.best, earned) : earned;
  progress.levels[levelId] = { completed: true, best, total };
  progress.inProgress = null;
  save(progress);
}
