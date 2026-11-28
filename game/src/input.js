// Keyboard and mouse/touch input. The turkey answers at once: Space / Up / W
// or a click/tap jumps (twice for a double jump), Down / S slides under the
// washing lines, P pauses, M mutes, R restarts from an end screen. A held key
// never repeats a jump — only fresh presses count.

import { KEYS } from './config.js';

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

export function createInput(canvas) {
  let actions = 0;
  let slideHeld = false;
  let jumpHeld = false;
  const held = new Set();

  function press(action) {
    actions |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (KEYS.jump.includes(event.code)) {
      press(ACTION_JUMP | ACTION_CONFIRM);
      jumpHeld = true;
      held.add('jump');
    } else if (KEYS.slide.includes(event.code)) {
      press(ACTION_SLIDE);
      slideHeld = true;
      held.add('slide');
    } else if (KEYS.pause.includes(event.code)) {
      press(ACTION_PAUSE);
    } else if (KEYS.mute.includes(event.code)) {
      press(ACTION_MUTE);
    } else if (KEYS.restart.includes(event.code)) {
      press(ACTION_RESTART | ACTION_CONFIRM);
    }
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    if (KEYS.jump.includes(event.code)) {
      jumpHeld = false;
      held.delete('jump');
    } else if (KEYS.slide.includes(event.code)) {
      slideHeld = false;
      held.delete('slide');
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // Actions pressed since the last read; reading clears them.
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    isSliding() { return slideHeld; },
    isJumpHeld() { return jumpHeld; },
    heldDirections() { return held; },
  };
}
