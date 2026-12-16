export const SAVE_KEY = 'fresco_caliper_campaign_v1';
export const TOTAL_LEVELS = 6;

export function createDefaultCampaignProgress() {
  return {
    unlockedLevel: 1,
    completedLevels: [],
    selectedLevel: 1,
    campaignCompleted: false,
    seenHowToPlay: false,
  };
}

export function isLevelUnlocked(progress, levelId) {
  return levelId >= 1 && levelId <= progress.unlockedLevel;
}

export function isLevelCompleted(progress, levelId) {
  return progress.completedLevels.includes(levelId);
}

export function recordLevelCompletion(progress, levelId) {
  if (levelId < 1 || levelId > TOTAL_LEVELS || !isLevelUnlocked(progress, levelId)) {
    return false;
  }

  const alreadyCompleted = progress.completedLevels.includes(levelId);
  if (!alreadyCompleted) {
    progress.completedLevels.push(levelId);
    progress.completedLevels.sort((a, b) => a - b);
  }

  if (levelId >= progress.unlockedLevel && levelId < TOTAL_LEVELS) {
    progress.unlockedLevel = levelId + 1;
  }

  if (levelId === TOTAL_LEVELS) {
    progress.campaignCompleted = true;
  }

  return !alreadyCompleted;
}

export function loadCampaignProgress(storage = getSafeStorage()) {
  const fallback = createDefaultCampaignProgress();
  if (!storage) {
    return fallback;
  }
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return fallback;
    }

    const completedSet = new Set();
    if (Array.isArray(parsed.completedLevels)) {
      for (const id of parsed.completedLevels) {
        if (Number.isInteger(id) && id >= 1 && id <= TOTAL_LEVELS) {
          completedSet.add(id);
        }
      }
    }

    // Enforce sequential unlock rules
    let sequentialUnlocked = 1;
    for (let id = 1; id < TOTAL_LEVELS; id++) {
      if (completedSet.has(id)) {
        sequentialUnlocked = id + 1;
      } else {
        break;
      }
    }

    const completedLevels = Array.from(completedSet)
      .filter((id) => id <= sequentialUnlocked)
      .sort((a, b) => a - b);

    const campaignCompleted = completedLevels.includes(TOTAL_LEVELS);
    const selectedLevel =
      Number.isInteger(parsed.selectedLevel) &&
      parsed.selectedLevel >= 1 &&
      parsed.selectedLevel <= sequentialUnlocked
        ? parsed.selectedLevel
        : 1;

    return {
      unlockedLevel: sequentialUnlocked,
      completedLevels,
      selectedLevel,
      campaignCompleted,
      seenHowToPlay: parsed.seenHowToPlay === true,
    };
  } catch {
    return fallback;
  }
}

export function saveCampaignProgress(progress, storage = getSafeStorage()) {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

function getSafeStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}
