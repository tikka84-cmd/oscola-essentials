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
// "total" is the level's current points total: if the content changes
// between sessions, a stale checkpoint no longer matches and is ignored.
export function saveCheckpoint(progress, levelId, index, earned, total) {
  progress.inProgress = { levelId, index, earned, total };
  save(progress);
}

export function takeCheckpoint(progress, levelId, total) {
  const cp = progress.inProgress;
  return cp && cp.levelId === levelId && cp.total === total ? cp : null;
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
  // A best score only carries over if the level still has the same total —
  // otherwise the content has changed and the old score is meaningless.
  const best =
    existing && existing.total === total ? Math.max(existing.best, earned) : earned;
  progress.levels[levelId] = { completed: true, best, total };
  progress.inProgress = null;
  save(progress);
}
