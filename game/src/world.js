// The world: a side-scrolling farm the turkey runs through, from the farmyard
// past the cornfield into the kitchen, chased by the farmer. The turkey runs
// on its own; the player jumps, double-jumps, slides and hides in haystacks.
// Every stumble costs a feather and lets the farmer gain; three feathers gone
// — or the farmer catching up — and the run ends caught. Reach 1000 m and the
// turkey slips out the kitchen window into the woods: escaped.

import {
  ESCAPE_METRES, FARMER, GROUND_Y, OBSTACLES, PICKUPS, PX_PER_METRE,
  SCORE, SPAWN, SPEED, STAGES, TURKEY, TURKEY_X,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDE = 32;
export const EVENT_JUMP = 64;
export const EVENT_DOUBLE_JUMP = 128;

const STAGE_OBSTACLES = [
  ['fence', 'bale', 'puddle', 'line'],
  ['stalk', 'pumpkin', 'line', 'fence'],
  ['vent', 'pot', 'knife', 'pumpkin'],
];

function stageIndexAt(metres) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (metres >= STAGES[i].from) return i;
  }
  return 0;
}

export function createWorld(random) {
  const state = {
    metres: 0,
    score: 0,
    feathers: 3,
    shield: false,
    stage: 0,
    speed: SPEED.start,
    gap: FARMER.startGap,
    player: {
      x: TURKEY_X, y: GROUND_Y - TURKEY.height, vy: 0,
      jumps: 0, sliding: false, slideTimer: 0, hidden: false, hideTimer: 0,
      stunTimer: 0, runPhase: 0,
    },
    farmer: { runPhase: 0, yellTimer: 0 },
    obstacles: [],
    pickups: [],
    haystacks: [],
    knives: [],
    clouds: [],
    spawnTimer: SPAWN.firstGap,
    pickupTimer: 2.2,
    hayTimer: 9,
    knifeTimer: 6,
    over: false,
    escaped: false,
    time: 0,
    message: '',
    messageTimer: 0,
  };

  for (let i = 0; i < 6; i += 1) {
    state.clouds.push({ x: random.range(0, 1280), y: random.range(40, 180), s: random.range(0.6, 1.4), v: random.range(6, 16) });
  }

  function reset() {
    state.metres = 0;
    state.score = 0;
    state.feathers = 3;
    state.shield = false;
    state.stage = 0;
    state.speed = SPEED.start;
    state.gap = FARMER.startGap;
    state.player.y = GROUND_Y - TURKEY.height;
    state.player.vy = 0;
    state.player.jumps = 0;
    state.player.sliding = false;
    state.player.slideTimer = 0;
    state.player.hidden = false;
    state.player.hideTimer = 0;
    state.player.stunTimer = 0;
    state.obstacles = [];
    state.pickups = [];
    state.haystacks = [];
    state.knives = [];
    state.spawnTimer = SPAWN.firstGap;
    state.pickupTimer = 2.2;
    state.hayTimer = 9;
    state.knifeTimer = 6;
    state.over = false;
    state.escaped = false;
    state.time = 0;
    state.message = '';
    state.messageTimer = 0;
  }

  function jump() {
    const p = state.player;
    if (state.over || state.escaped || p.hidden) return false;
    if (p.stunTimer > 0) return false;
    if (p.y >= GROUND_Y - TURKEY.height - 0.5) {
      p.vy = -TURKEY.jumpSpeed;
      p.jumps = 1;
      return true;
    }
    if (p.jumps === 1) {
      p.vy = -TURKEY.doubleJumpSpeed;
      p.jumps = 2;
      return true;
    }
    return false;
  }

  function slideStart() {
    const p = state.player;
    if (state.over || state.escaped || p.hidden) return;
    // Near a haystack, sliding ducks the turkey into it: hidden from the farmer.
    for (const hay of state.haystacks) {
      if (Math.abs(hay.x - TURKEY_X) < 90 && !hay.used) {
        hay.used = true;
        p.hidden = true;
        p.hideTimer = 1.4;
        state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.hideBonus);
        state.score += SCORE.hide;
        state.message = 'Hidden in the hay! The farmer loses you...';
        state.messageTimer = 1.6;
        return EVENT_HIDE;
      }
    }
    p.sliding = true;
    p.slideTimer = 0.45;
    return EVENT_NONE;
  }

  function spawnObstacle(forceKind) {
    const pool = STAGE_OBSTACLES[state.stage];
    const kind = forceKind ?? random.pick(pool);
    const def = OBSTACLES[kind];
    const obstacle = {
      kind, x: 1360,
      // A 'top' obstacle (the washing line) hangs at head height: its box is
      // the top band, so a sliding turkey passes under it and a standing one
      // walks into it. Every other obstacle stands on the ground.
      y: def.top ? GROUND_Y - TURKEY.height : GROUND_Y - def.height,
      width: def.width, height: def.height,
      def, active: true, passed: false,
    };
    if (kind === 'knife') {
      // A knife drops from the rack above, telegraphed, then sticks in the ground.
      obstacle.falling = true;
      obstacle.y = -80;
      obstacle.fallSpeed = 620;
      obstacle.targetY = GROUND_Y - def.height;
      state.knives.push(obstacle);
      return;
    }
    if (kind === 'pumpkin') obstacle.rollPhase = 0;
    state.obstacles.push(obstacle);
  }

  function spawnPickup() {
    const roll = random.next();
    const kind = roll < 0.12 ? 'feather' : roll < 0.3 ? 'pie' : 'corn';
    const def = PICKUPS[kind];
    const low = kind === 'corn' && random.chance(0.5);
    state.pickups.push({
      kind, x: 1360, y: low ? GROUND_Y - 46 : GROUND_Y - 150 - random.range(0, 60),
      width: def.width, height: def.height, def, active: true, bob: random.range(0, 6),
    });
  }

  function spawnHaystack() {
    state.haystacks.push({ x: 1360, width: 96, height: 78, used: false, active: true });
  }

  function hitObstacle(obstacle) {
    const p = state.player;
    if (state.shield) {
      state.shield = false;
      state.message = 'Golden feather saved you!';
      state.messageTimer = 1.4;
      obstacle.active = false;
      return EVENT_HIT;
    }
    state.feathers -= 1;
    state.gap = Math.max(0, state.gap - FARMER.gainOnHit);
    p.stunTimer = 0.7;
    p.vy = -260;
    obstacle.active = false;
    state.message = state.feathers > 0 ? 'Ouch! The farmer is gaining!' : 'The farmer is right behind you!';
    state.messageTimer = 1.4;
    if (state.feathers <= 0 || state.gap <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, actions) {
    if (state.over || state.escaped) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    const p = state.player;

    if (actions.jump) {
      const before = state.player.jumps;
      const jumped = jump();
      if (jumped) events |= before === 1 ? EVENT_DOUBLE_JUMP : EVENT_JUMP;
    }
    if (actions.slide) events |= slideStart();

    // Hiding freezes the run while the farmer searches past the haystack.
    if (p.hidden) {
      p.hideTimer -= dt;
      state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.recoverPerSecond * dt * 2);
      if (p.hideTimer <= 0) {
        p.hidden = false;
        state.message = 'Back on the run!';
        state.messageTimer = 1;
      }
      // The world still scrolls slowly past while hidden.
      const crawl = state.speed * 0.25 * dt;
      state.obstacles.forEach((o) => { o.x -= crawl; });
      state.pickups.forEach((o) => { o.x -= crawl; });
      state.haystacks.forEach((o) => { o.x -= crawl; });
      state.farmer.runPhase += dt * 10;
      return events;
    }

    // Speed and distance.
    const targetSpeed = Math.min(SPEED.max, SPEED.start + state.metres * SPEED.perMetre);
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.5);
    let speed = state.speed;
    if (p.stunTimer > 0) {
      p.stunTimer -= dt;
      speed *= 0.45;
    }
    const dx = speed * dt;
    state.metres += dx / PX_PER_METRE;
    state.score += dx / PX_PER_METRE * SCORE.metre;
    p.runPhase += dt * (6 + state.speed / 60);

    // The farmer gains when you stumble, loses ground when you run clean.
    if (p.stunTimer <= 0) state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.recoverPerSecond * dt);
    if (state.gap <= 0) {
      state.over = true;
      return events | EVENT_OVER;
    }

    // Stage changes.
    const stage = stageIndexAt(state.metres);
    if (stage !== state.stage) {
      state.stage = stage;
      state.score += SCORE.stageBonus;
      state.message = `Into ${STAGES[stage].name} — keep running!`;
      state.messageTimer = 2;
      events |= EVENT_STAGE;
    }

    // Gravity and landing.
    p.vy += TURKEY.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y - TURKEY.height) {
      p.y = GROUND_Y - TURKEY.height;
      p.vy = 0;
      p.jumps = 0;
    }
    if (p.slideTimer > 0) {
      p.slideTimer -= dt;
      if (p.slideTimer <= 0) p.sliding = false;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const gap = Math.max(SPAWN.minGap, SPAWN.maxGap - state.metres / 1400) + random.range(0, 0.5);
      state.spawnTimer = gap;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = random.range(1.6, 3.4);
    }
    state.hayTimer -= dt;
    if (state.hayTimer <= 0 && state.stage < 2) {
      spawnHaystack();
      state.hayTimer = random.range(11, 17);
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && state.stage === 2) {
      spawnObstacle('knife');
      state.knifeTimer = random.range(4, 7);
    }

    // Move and collide with obstacles.
    const body = turkeyBody();
    for (const o of state.obstacles) {
      if (!o.active) continue;
      o.x -= dx;
      if (o.kind === 'pumpkin') o.rollPhase += dt * 9;
      if (o.x + o.width < -40) { o.active = false; continue; }
      if (o.x > TURKEY_X + TURKEY.width + 30) continue;
      if (o.def.slow && overlaps(body, o)) {
        // Mud: no feather lost, but the farmer gains and you slow down.
        state.gap = Math.max(0, state.gap - FARMER.gainOnMud);
        state.speed *= 0.92;
        o.active = false;
        state.message = 'Mud! The farmer gains...';
        state.messageTimer = 1.2;
        events |= EVENT_HIT;
        continue;
      }
      if (overlaps(body, o)) {
        events |= hitObstacle(o);
        if (events & EVENT_OVER) return events;
      }
    }

    // Falling knives: drop, stick, then behave like any obstacle.
    for (const k of state.knives) {
      if (!k.active) continue;
      if (k.falling) {
        k.y += k.fallSpeed * dt;
        k.x -= dx * 0.4;
        if (k.y >= k.targetY) {
          k.y = k.targetY;
          k.falling = false;
          state.obstacles.push(k);
        }
      }
    }
    state.knives = state.knives.filter((k) => k.active && (k.falling || k.x > -60));

    // Pickups.
    for (const pk of state.pickups) {
      if (!pk.active) continue;
      pk.x -= dx;
      pk.bob += dt * 4;
      if (pk.x + pk.width < -40) { pk.active = false; continue; }
      if (overlaps(body, { x: pk.x, y: pk.y + Math.sin(pk.bob) * 4, width: pk.width, height: pk.height })) {
        pk.active = false;
        state.score += pk.def.score;
        if (pk.kind === 'feather') {
          state.shield = true;
          state.message = 'Golden feather! One free hit.';
        } else if (pk.kind === 'pie') {
          state.message = 'Pumpkin pie! +250';
        } else {
          state.message = 'Corn! +50';
          state.gap = Math.min(FARMER.maxGap, state.gap + 3);
        }
        state.messageTimer = 1.2;
        events |= EVENT_PICKUP;
      }
    }

    // Haystacks drift past.
    for (const hay of state.haystacks) {
      if (!hay.active) continue;
      hay.x -= dx;
      if (hay.x + hay.width < -60) hay.active = false;
    }

    // Clouds drift.
    for (const c of state.clouds) {
      c.x -= c.v * dt;
      if (c.x < -120) { c.x = 1360; c.y = random.range(40, 180); }
    }

    // Farmer animation and yells.
    state.farmer.runPhase += dt * (7 + state.speed / 55);
    state.farmer.yellTimer -= dt;
    if (state.gap < 60 && state.farmer.yellTimer <= 0) {
      state.farmer.yellTimer = 3;
      events |= EVENT_HIT;
    }

    // Escape!
    if (state.metres >= ESCAPE_METRES) {
      state.escaped = true;
      state.score += 1000;
      return events | EVENT_ESCAPED;
    }

    // Prune spent entities.
    state.obstacles = state.obstacles.filter((o) => o.active && o.x + o.width > -60);
    state.pickups = state.pickups.filter((o) => o.active && o.x + o.width > -60);
    state.haystacks = state.haystacks.filter((o) => o.active && o.x + o.width > -60);
    return events;
  }

  function turkeyBody() {
    const p = state.player;
    const height = p.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY_X + 8, y: p.y + (TURKEY.height - height), width: TURKEY.width - 16, height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  // Attract mode behind the title screen: the world strolls with no danger.
  function attract(dt) {
    state.time += dt;
    for (const c of state.clouds) {
      c.x -= c.v * dt;
      if (c.x < -120) { c.x = 1360; c.y = random.range(40, 180); }
    }
    state.player.runPhase += dt * 7;
    state.farmer.runPhase += dt * 8;
  }

  return { state, reset, step, jump, slideStart, attract, stageIndexAt };
}
