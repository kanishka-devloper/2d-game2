import {
  GAME_STATES,
  createInitialState,
  loadLevel,
  resetGameplayState,
  setGameState,
  updateGameplay,
  selectLane,
  adjustCaliper,
  applyTreatment,
  launchLevelFromSelect,
  moveLevelSelection,
  completeHowToPlay,
} from './state.js';
import { TOTAL_LEVELS } from './systems/campaign.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT, attachInput } from './input.js';
import { renderFrame } from './render/renderer.js';
import { createAudioSystem } from './systems/audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const srStatus = document.getElementById('sr-status');

canvas.width = LOGICAL_WIDTH;
canvas.height = LOGICAL_HEIGHT;

const state = createInitialState();
const audio = createAudioSystem();
const DEV_MODE =
  typeof window !== 'undefined' &&
  /(?:^\?|&)dev(?:=|&|$)/.test(window.location?.search ?? '');

state.onAudioEvent = (eventType) => {
  if (state.mode === GAME_STATES.PLAYING) {
    audio.play(eventType);
  }
};

function handleConfirm() {
  if (state.mode === GAME_STATES.MENU) {
    if (!state.campaignProgress.seenHowToPlay) {
      setGameState(state, GAME_STATES.HOW_TO_PLAY);
    } else {
      setGameState(state, GAME_STATES.LEVEL_SELECT);
    }
  } else if (state.mode === GAME_STATES.HOW_TO_PLAY) {
    completeHowToPlay(state);
  } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
    launchLevelFromSelect(state, state.campaignProgress.selectedLevel);
  } else if (state.mode === GAME_STATES.PAUSED) {
    setGameState(state, GAME_STATES.PLAYING);
  } else if (state.mode === GAME_STATES.WON) {
    if (state.currentLevelId < TOTAL_LEVELS) {
      launchLevelFromSelect(state, state.currentLevelId + 1);
    } else {
      setGameState(state, GAME_STATES.LEVEL_SELECT);
    }
  } else if (state.mode === GAME_STATES.LOST) {
    loadLevel(state, state.currentLevelId);
    setGameState(state, GAME_STATES.PLAYING);
  }
}

function handlePauseToggle() {
  if (state.mode === GAME_STATES.PLAYING) {
    setGameState(state, GAME_STATES.PAUSED);
  } else if (state.mode === GAME_STATES.PAUSED) {
    setGameState(state, GAME_STATES.PLAYING);
  } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
    setGameState(state, GAME_STATES.MENU);
  }
}

attachInput(canvas, state, {
  onConfirm: () => {
    audio.unlock();
    handleConfirm();
  },
  onPauseToggle: () => {
    audio.unlock();
    handlePauseToggle();
  },
  onSelectLane: (laneIndex) => {
    audio.unlock();
    selectLane(state, laneIndex);
  },
  onAdjustCaliper: (deltaSteps) => {
    audio.unlock();
    adjustCaliper(state, deltaSteps);
  },
  onLimeTreatment: () => {
    audio.unlock();
    applyTreatment(state);
  },
  onToggleMute: () => {
    audio.unlock();
    state.audioMuted = audio.toggleMute();
  },
  onHowToPlay: () => {
    audio.unlock();
    if (state.mode === GAME_STATES.MENU || state.mode === GAME_STATES.LEVEL_SELECT) {
      setGameState(state, GAME_STATES.HOW_TO_PLAY);
    }
  },
  onDevLoadLevel: (levelId) => {
    if (!DEV_MODE) {
      return;
    }
    audio.unlock();
    loadLevel(state, levelId);
    setGameState(state, GAME_STATES.PLAYING);
  },
  onNavigate: (delta) => {
    if (state.mode === GAME_STATES.LEVEL_SELECT) {
      moveLevelSelection(state, delta);
    }
  },
  onClick: (x, y) => {
    audio.unlock();
    if (state.mode === GAME_STATES.MENU) {
      handleConfirm();
    } else if (state.mode === GAME_STATES.HOW_TO_PLAY) {
      completeHowToPlay(state);
    } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
      const clickedId = hitTestLevelCard(x, y);
      if (clickedId !== null) {
        state.campaignProgress.selectedLevel = clickedId;
        launchLevelFromSelect(state, clickedId);
      }
    } else if (state.mode === GAME_STATES.WON || state.mode === GAME_STATES.LOST) {
      handleConfirm();
    }
  },
});

function hitTestLevelCard(x, y) {
  const cols = 3;
  const cardW = 320;
  const cardH = 175;
  const gapX = 36;
  const gapY = 28;
  const startX = (LOGICAL_WIDTH - (cols * cardW + (cols - 1) * gapX)) / 2;
  const startY = 170;

  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);
    if (x >= cx && x <= cx + cardW && y >= cy && y <= cy + cardH) {
      return i + 1;
    }
  }
  return null;
}

let lastAnnouncedMode = null;
let lastAnnouncedLevelId = null;
let lastAnnouncedNotice = '';

function announceStateIfChanged() {
  if (!srStatus) {
    return;
  }
  if (state.mode === GAME_STATES.LEVEL_SELECT) {
    if (state.levelSelectNotice && state.levelSelectNotice !== lastAnnouncedNotice) {
      lastAnnouncedNotice = state.levelSelectNotice;
      srStatus.textContent = state.levelSelectNotice;
    } else if (!state.levelSelectNotice) {
      lastAnnouncedNotice = '';
    }
  }
  const modeChanged = state.mode !== lastAnnouncedMode;
  const levelChanged =
    state.mode === GAME_STATES.PLAYING && state.currentLevelId !== lastAnnouncedLevelId;
  if (!modeChanged && !levelChanged) {
    return;
  }

  lastAnnouncedMode = state.mode;
  lastAnnouncedLevelId = state.currentLevelId;

  if (state.mode === GAME_STATES.MENU) {
    srStatus.textContent = 'Main menu. Press Enter or click to begin, or H for How to Play.';
  } else if (state.mode === GAME_STATES.HOW_TO_PLAY) {
    srStatus.textContent = 'How to Play. Press Enter, Space, or click to continue to Level Select.';
  } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
    srStatus.textContent = 'Level selection. Use arrow keys to choose a level and Enter to start.';
  } else if (state.mode === GAME_STATES.PLAYING) {
    const title = state.currentLevel?.title ?? 'Scaffold';
    srStatus.textContent = `Playing Level ${state.currentLevelId}: ${title}.`;
  } else if (state.mode === GAME_STATES.PAUSED) {
    srStatus.textContent = 'Game paused. Press Escape or Enter to resume.';
  } else if (state.mode === GAME_STATES.WON) {
    srStatus.textContent =
      state.currentLevelId >= TOTAL_LEVELS
        ? 'Master of the Dome! Campaign complete.'
        : `Level ${state.currentLevelId} complete. Press Enter for next level.`;
  } else if (state.mode === GAME_STATES.LOST) {
    srStatus.textContent = 'Time expired. Press Enter to retry level.';
  }
}

let lastTimestamp = 0;

function loop(timestamp) {
  const dt = lastTimestamp === 0 ? 0 : Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  if (state.mode !== GAME_STATES.PAUSED) {
    state.elapsedTime += dt;
  }

  updateGameplay(state, dt);
  announceStateIfChanged();
  renderFrame(ctx, state);
  window.requestAnimationFrame(loop);
}

window.requestAnimationFrame(loop);
