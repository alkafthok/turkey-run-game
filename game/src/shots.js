// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one runs
// the real world forward from a fresh reset for a fixed number of steps, so the
// frame is what a short game really looks like, and the same seed always gives
// the same frame. The autopilot looks at the next obstacle ahead: it jumps
// fences, bales, stalks, pumpkins, pots and stuck knives, slides under the
// washing lines, and ducks into a haystack when one is close. The caught scene
// uses a pilot that never jumps, so the farmer catches the turkey the honest
// way; the escaped scene uses the good pilot for the whole 1000 m.

import { EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { GROUND_Y, STEP, TURKEY, TURKEY_X } from './config.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 20;
const LIMIT_SECONDS = 600;
const SAMPLE = 1 / 60;
const JUMP_AHEAD = 150;
const SLIDE_AHEAD = 130;

/** The next obstacle or knife the turkey will reach, or null. */
function nextThreat(state) {
  let threat = null;
  const consider = (o) => {
    if (!o.active || o.x < TURKEY_X) return;
    if (threat === null || o.x < threat.x) threat = o;
  };
  for (const o of state.obstacles) consider(o);
  for (const k of state.knives) if (k.falling) consider({ x: k.x, kind: 'knife', falling: true });
  return threat;
}

/** What a skilled player would press this step: jump, slide, or nothing. */
function autopilot(state) {
  const p = state.player;
  const threat = nextThreat(state);
  const actions = { jump: false, slide: false };
  if (threat === null || p.hidden || p.stunTimer > 0) return actions;
  const distance = threat.x - TURKEY_X;
  const grounded = p.y >= GROUND_Y - TURKEY.height - 0.5;
  if (threat.kind === 'line') {
    if (distance < SLIDE_AHEAD && grounded) actions.slide = true;
    return actions;
  }
  if (threat.kind === 'knife' && threat.falling) {
    // A falling knife is not jumped yet: wait until it sticks, then clear it.
    return actions;
  }
  if (threat.kind === 'puddle') {
    if (distance < JUMP_AHEAD && grounded) actions.jump = true;
    return actions;
  }
  if (distance < JUMP_AHEAD && grounded) actions.jump = true;
  // Airborne over a close pair of obstacles: spend the double jump.
  if (distance < 120 && !grounded && p.jumps === 1) actions.jump = true;
  return actions;
}

/** A pilot that never jumps or slides: the turkey stumbles into everything. */
function lazyPilot() {
  return { jump: false, slide: false };
}

function runWorld(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, pilot(world.state));
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / SAMPLE; i += 1) world.attract(SAMPLE);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runWorld(world, PLAY_SECONDS, autopilot);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    runWorld(world, LIMIT_SECONDS, autopilot);
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // 'caught' and anything else: the lazy pilot gets caught.
  runWorld(world, LIMIT_SECONDS, lazyPilot);
  return { screen: world.state.over ? SCREEN_CAUGHT : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
