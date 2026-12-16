export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WON: 'WON',
  LOST: 'LOST',
});

export function createInitialState() {
  return {
    mode: GAME_STATES.MENU,
    elapsedTime: 0,
    pointer: {
      x: 640,
      y: 360,
      isDown: false,
    },
  };
}

export function setGameState(state, nextMode) {
  if (!Object.values(GAME_STATES).includes(nextMode)) {
    return false;
  }
  state.mode = nextMode;
  return true;
}
