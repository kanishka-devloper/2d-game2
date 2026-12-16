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
} from './state.js';
import { TOTAL_LEVELS } from './systems/campaign.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT, attachInput } from './input.js';
import { renderFrame } from './render/renderer.js';
import { createAudioSystem } from './systems/audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

canvas.width = LOGICAL_WIDTH;
canvas.height = LOGICAL_HEIGHT;

const state = createInitialState();
const audio = createAudioSystem();

state.onAudioEvent = (eventType) => {
  if (state.mode === GAME_STATES.PLAYING) {
    audio.play(eventType);
  }
};

function handleConfirm() {
  if (state.mode === GAME_STATES.MENU) {
    setGameState(state, GAME_STATES.LEVEL_SELECT);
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
  onDevLoadLevel: (levelId) => {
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
      setGameState(state, GAME_STATES.LEVEL_SELECT);
    } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
      const clickedId = hitTestLevelCard(x, y);
      if (clickedId !== null) {
        state.campaignProgress.selectedLevel = clickedId;
        launchLevelFromSelect(state, clickedId);
      }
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

let lastTimestamp = 0;

function loop(timestamp) {
  const dt = lastTimestamp === 0 ? 0 : Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  if (state.mode !== GAME_STATES.PAUSED) {
    state.elapsedTime += dt;
  }

  updateGameplay(state, dt);
  renderFrame(ctx, state);
  window.requestAnimationFrame(loop);
}

window.requestAnimationFrame(loop);
