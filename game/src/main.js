// Boot and the one loop: input is read once per frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens: title,
// play, paused, caught and escaped.
//
// ?seed=N fixes the farm's layout. ?shot=title|play|caught|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_DOUBLE_JUMP, EVENT_ESCAPED, EVENT_HIDE, EVENT_HIT, EVENT_JUMP, EVENT_OVER, EVENT_PICKUP, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SLIDE, createInput } from './input.js';
import { createRenderer, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.sfx.unlock();
    audio.sfx.gobble();
    audio.startMusic();
    announce('Running! Jump the fences, dodge the knives, reach the woods.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    audio.stopMusic();
    if (escaped) audio.sfx.escaped();
    else audio.sfx.caught();
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(escaped
      ? `Escaped! Score ${score}. Best ${best}.`
      : `Caught. Score ${score}. Best ${best}. Press R to run again.`);
  }

  function playSounds(events) {
    if (events & EVENT_JUMP) audio.sfx.jump();
    if (events & EVENT_DOUBLE_JUMP) audio.sfx.doubleJump();
    if (events & EVENT_PICKUP) audio.sfx.corn();
    if (events & EVENT_HIDE) audio.sfx.hide();
    if (events & EVENT_STAGE) audio.sfx.stage();
    if (events & EVENT_HIT) {
      audio.sfx.hit();
      audio.sfx.farmerYell();
    }
  }

  // One world's step. `actions` carries this frame's fresh presses; only the
  // first step of the frame may spend the jump, so a held key never jumps twice.
  function step(actions, firstStep) {
    if (screen === SCREEN_TITLE) {
      world.attract(STEP);
      return;
    }
    const jump = firstStep && Boolean(actions & ACTION_JUMP);
    const slide = Boolean(actions & ACTION_SLIDE) || input.isSliding();
    const events = world.step(STEP, { jump, slide });
    playSounds(events);
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_HIT) {
      const left = world.state.feathers;
      announce(left === 1 ? 'Hit. 1 feather left.' : `Hit. ${left} feathers left.`);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      if (!muted && screen === SCREEN_PLAY) audio.startMusic();
      announce(muted ? 'Muted.' : 'Sound on.');
      return;
    }
    if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Running!');
    } else if ((screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) && (actions & (ACTION_RESTART | ACTION_CONFIRM))) {
      startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Read the frame's presses once: the screen handler spends the menu keys,
    // the first world step spends the jump.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let firstStep = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(actions, firstStep);
        firstStep = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to start the escape.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
