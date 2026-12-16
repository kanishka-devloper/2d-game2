export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export function toLogicalCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return { x: 0, y: 0 };
  }
  const scaleX = LOGICAL_WIDTH / rect.width;
  const scaleY = LOGICAL_HEIGHT / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

export function attachInput(canvas, state, handlers) {
  const heldKeys = new Set();

  const onKeyDown = (event) => {
    const keyId = event.code || event.key;
    if (event.repeat || heldKeys.has(keyId)) {
      return;
    }
    heldKeys.add(keyId);

    if (
      event.key === ' ' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown'
    ) {
      event.preventDefault?.();
    }

    if (event.key === 'Enter' || event.key === ' ') {
      handlers.onConfirm?.();
    } else if (event.key === 'Escape') {
      handlers.onPauseToggle?.();
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      handlers.onSelectLane?.(Number(event.key) - 1);
    } else if (event.key === '[') {
      handlers.onAdjustCaliper?.(-1);
    } else if (event.key === ']') {
      handlers.onAdjustCaliper?.(1);
    } else if (event.key === 'l' || event.key === 'L') {
      handlers.onLimeTreatment?.();
    } else if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleMute?.();
    } else if (event.key === 'h' || event.key === 'H') {
      handlers.onHowToPlay?.();
    } else if (event.key === 'F2') {
      handlers.onDevLoadLevel?.(2);
    } else if (event.key === 'F3') {
      handlers.onDevLoadLevel?.(3);
    } else if (event.key === 'F4') {
      handlers.onDevLoadLevel?.(4);
    } else if (event.key === 'F5') {
      handlers.onDevLoadLevel?.(5);
    } else if (event.key === 'F6') {
      handlers.onDevLoadLevel?.(6);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      handlers.onNavigate?.(-1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      handlers.onNavigate?.(1);
    }
  };

  const onKeyUp = (event) => {
    const keyId = event.code || event.key;
    heldKeys.delete(keyId);
  };

  const resetInputs = () => {
    heldKeys.clear();
    state.pointer.isDown = false;
  };

  const onPointerMove = (event) => {
    const pos = toLogicalCoords(canvas, event.clientX, event.clientY);
    state.pointer.x = pos.x;
    state.pointer.y = pos.y;
  };

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    const pos = toLogicalCoords(canvas, event.clientX, event.clientY);
    state.pointer.x = pos.x;
    state.pointer.y = pos.y;
    state.pointer.isDown = true;
    handlers.onClick?.(pos.x, pos.y);
  };

  const onPointerUp = () => {
    state.pointer.isDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', resetInputs);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', resetInputs);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
  };
}
