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
} from './state.js';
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
    loadLevel(state, 1);
    setGameState(state, GAME_STATES.PLAYING);
  } else if (state.mode === GAME_STATES.PAUSED) {
    setGameState(state, GAME_STATES.PLAYING);
  } else if (state.mode === GAME_STATES.WON || state.mode === GAME_STATES.LOST) {
    setGameState(state, GAME_STATES.MENU);
  }
}

function handlePauseToggle() {
  if (state.mode === GAME_STATES.PLAYING) {
    setGameState(state, GAME_STATES.PAUSED);
  } else if (state.mode === GAME_STATES.PAUSED) {
    setGameState(state, GAME_STATES.PLAYING);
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
  onClick: () => {
    audio.unlock();
    if (state.mode === GAME_STATES.MENU) {
      loadLevel(state, 1);
      setGameState(state, GAME_STATES.PLAYING);
    }
  },
});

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
