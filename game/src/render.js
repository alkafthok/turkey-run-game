// Everything the player sees, drawn on one canvas: the turkey, the farmer
// chasing it, the farmyard, the cornfield and the kitchen scrolling past, and
// the HUD and screens. All art is drawn in code — no image files.

import { ESCAPE_METRES, GROUND_Y, STAGES, TURKEY, TURKEY_X, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };
  let offsetX = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale.x = canvas.width / VIEW.width;
    scale.y = canvas.height / VIEW.height;
    offsetX = 0;
  }
  resize();
  window.addEventListener('resize', resize);

  function sky(state) {
    const stage = STAGES[state.stage];
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    // Sun or kitchen moon.
    ctx.fillStyle = state.stage === 2 ? '#f5d76e' : '#fff3b0';
    ctx.beginPath();
    ctx.arc(1120, 90, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cloud of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, 52 * cloud.s, 20 * cloud.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x + 34 * cloud.s, cloud.y + 6, 36 * cloud.s, 16 * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function background(state) {
    const parallax = state.metres * 10;
    ctx.save();
    if (state.stage === 0) {
      // The barn and the fence line of the farmyard.
      drawBarn(980 - (parallax * 0.25 % 1400), 430);
      ctx.fillStyle = '#8b5a2b';
      for (let x = -((parallax * 0.5) % 90); x < VIEW.width; x += 90) {
        ctx.fillRect(x, 540, 8, 60);
        ctx.fillRect(x + 40, 540, 8, 60);
      }
      ctx.fillRect(0, 556, VIEW.width, 8);
    } else if (state.stage === 1) {
      // Corn stalks marching past.
      for (let x = -((parallax * 0.6) % 110); x < VIEW.width; x += 110) {
        drawCornStalk(x, 600, 1);
      }
      drawScarecrow(700 - (parallax * 0.3 % 1600), 600);
    } else {
      // The kitchen: tiled wall, hanging pots, the oven glowing at the back.
      ctx.fillStyle = '#6b4a3a';
      ctx.fillRect(0, 0, VIEW.width, 40);
      ctx.fillStyle = '#8a6a52';
      for (let x = 0; x < VIEW.width; x += 80) ctx.fillRect(x, 40, 2, GROUND_Y - 40);
      drawHangingPot(300, 60);
      drawHangingPot(520, 60);
      drawHangingPot(900, 60);
      drawOven(1080, 470);
    }
    ctx.restore();
  }

  function drawBarn(x, y) {
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(x, y, 190, 150);
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 95, y - 70);
    ctx.lineTo(x + 202, y);
    ctx.closePath();
    ctx.fillStyle = '#7e2a20';
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(x + 70, y + 70, 50, 80);
    ctx.strokeStyle = '#7e2a20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 70);
    ctx.lineTo(x + 120, y + 150);
    ctx.moveTo(x + 120, y + 70);
    ctx.lineTo(x + 70, y + 150);
    ctx.stroke();
  }

  function drawCornStalk(x, baseY, scaleFactor) {
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 7 * scaleFactor;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + 12, baseY - 90, x - 4, baseY - 165 * scaleFactor);
    ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.ellipse(x + 8, baseY - 110 * scaleFactor, 12 * scaleFactor, 26 * scaleFactor, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6fa03c';
    ctx.beginPath();
    ctx.ellipse(x - 22, baseY - 70, 26, 10, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 22, baseY - 100, 26, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScarecrow(x, baseY) {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 130);
    ctx.lineTo(x, baseY);
    ctx.moveTo(x - 45, baseY - 100);
    ctx.lineTo(x + 45, baseY - 100);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(x - 42, baseY - 102);
    ctx.lineTo(x + 42, baseY - 102);
    ctx.lineTo(x + 20, baseY - 30);
    ctx.lineTo(x - 20, baseY - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(x, baseY - 140, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(x - 20, baseY - 152);
    ctx.lineTo(x + 20, baseY - 152);
    ctx.lineTo(x, baseY - 168);
    ctx.closePath();
    ctx.fill();
  }

  function drawHangingPot(x, y) {
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = '#4a4a4a';
    ctx.beginPath();
    ctx.arc(x, y + 18, 26, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(x - 26, y + 14, 52, 8);
  }

  function drawOven(x, y) {
    ctx.fillStyle = '#2e2e2e';
    roundRect(ctx, x, y, 130, 130, 10);
    ctx.fill();
    ctx.fillStyle = '#ff7b2f';
    roundRect(ctx, x + 16, y + 18, 98, 60, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, x + 26, y + 28, 78, 40, 4);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(x + 16, y + 92, 98, 8);
  }

  function ground(state) {
    const stage = STAGES[state.stage];
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
    // Speed lines on the ground.
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    const offset = (state.metres * 10) % 120;
    for (let x = -offset; x < VIEW.width; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 46);
      ctx.lineTo(x + 50, GROUND_Y + 46);
      ctx.stroke();
    }
  }

  function drawTurkey(state, x, y, sliding, hidden, phase) {
    if (hidden) return;
    const bob = Math.sin(phase) * 3;
    const legSwing = Math.sin(phase * 2) * 10;
    ctx.save();
    ctx.translate(x, y + bob);
    // Tail fan.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.42);
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a4b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.42);
      ctx.beginPath();
      ctx.ellipse(0, -26, 4, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(28, 48);
    ctx.lineTo(28 + legSwing, 58);
    ctx.moveTo(40, 48);
    ctx.lineTo(40 - legSwing, 58);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(34, 30, 30, sliding ? 16 : 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9c6b33';
    ctx.beginPath();
    ctx.ellipse(34, 26, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle, eye.
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(58, 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8912d';
    ctx.beginPath();
    ctx.moveTo(68, 6);
    ctx.lineTo(82, 10);
    ctx.lineTo(68, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.ellipse(64, 18, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(61, 4, 3, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#5e3a17';
    ctx.beginPath();
    ctx.ellipse(30, 30, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.gap;
    // The farmer runs just behind the turkey: at the largest gap he is still
    // peeking in from the left edge, so the chase is always on screen.
    const x = TURKEY_X - 30 - gap;
    const phase = state.farmer.runPhase;
    const legSwing = Math.sin(phase * 2) * 12;
    const bob = Math.abs(Math.sin(phase)) * 4;
    ctx.save();
    ctx.translate(x, GROUND_Y - 108 + bob);
    // Legs and overalls.
    ctx.strokeStyle = '#2e4a6b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(20, 62);
    ctx.lineTo(20 + legSwing, 104);
    ctx.moveTo(36, 62);
    ctx.lineTo(36 - legSwing, 104);
    ctx.stroke();
    ctx.fillStyle = '#3b6ea5';
    roundRect(ctx, 12, 30, 34, 38, 6);
    ctx.fill();
    // Shirt and arms reaching for the turkey.
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, 8, 34, 44, 22, 8);
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(46, 40);
    ctx.lineTo(66, 30 + Math.sin(phase) * 4);
    ctx.stroke();
    // Head, beard, hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(30, 18, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(30, 28, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#8a6a2f';
    ctx.fillRect(10, 6, 40, 6);
    ctx.fillRect(18, -10, 24, 18);
    // Angry eyes.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(34, 14, 4, 4);
    ctx.fillRect(44, 14, 4, 4);
    ctx.restore();
    // Shout bubble when he is close.
    if (gap < 70) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x + 10, GROUND_Y - 168, 92, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('COME BACK!', x + 18, GROUND_Y - 148);
    }
  }

  function drawObstacle(o) {
    ctx.save();
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(o.x, o.y + 10, 6, o.height - 10);
      ctx.fillRect(o.x + o.width - 6, o.y + 10, 6, o.height - 10);
      ctx.fillRect(o.x - 4, o.y + 14, o.width + 8, 7);
      ctx.fillRect(o.x - 4, o.y + 34, o.width + 8, 7);
    } else if (o.kind === 'bale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a87c22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5a3d24';
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2, o.y + 8, o.width / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2 - 14, o.y + 5, 18, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'stalk') {
      drawCornStalk(o.x + 10, GROUND_Y, 0.55);
    } else if (o.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
      ctx.rotate(o.rollPhase ?? 0);
      ctx.fillStyle = '#e8722a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 21, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 21, 0, Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    } else if (o.kind === 'line') {
      // The wire and short sheets hang at head height: a sliding turkey ducks under.
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x - 30, o.y + 6);
      ctx.lineTo(o.x + o.width + 30, o.y + 6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(o.x - 8, o.y + 6, 16, 18);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(o.x + 12, o.y + 6, 16, 16);
      ctx.fillStyle = '#f1c40f';
      ctx.fillRect(o.x - 2, o.y + 2, 4, 6);
      ctx.fillRect(o.x + 18, o.y + 2, 4, 6);
    } else if (o.kind === 'vent') {
      ctx.fillStyle = '#2e2e2e';
      ctx.fillRect(o.x, o.y + 8, o.width, 12);
      ctx.fillStyle = '#ff7b2f';
      for (let i = 0; i < 4; i += 1) {
        const flicker = 8 + Math.sin(Date.now() / 90 + i * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(o.x + 8 + i * 18, o.y + 8);
        ctx.lineTo(o.x + 14 + i * 18, o.y - flicker - 6);
        ctx.lineTo(o.x + 20 + i * 18, o.y + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('HOT!', o.x + 22, o.y + 34);
    } else if (o.kind === 'pot') {
      ctx.fillStyle = '#4a4a4a';
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + 26, 26, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(o.x, o.y + 22, o.width, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(o.x + 18, o.y + 14, 6, 0, Math.PI * 2);
      ctx.arc(o.x + 34, o.y + 8, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'knife') {
      if (o.falling) {
        // Telegraph: a shadow where it will land, and a glint above.
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(o.x + 7, GROUND_Y + 4, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dfe6e9';
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + 50);
        ctx.lineTo(o.x + 14, o.y + 50);
        ctx.lineTo(o.x + 7, o.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7a4a21';
        ctx.fillRect(o.x + 2, o.y + 48, 10, 12);
      } else {
        ctx.fillStyle = '#dfe6e9';
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + 50);
        ctx.lineTo(o.x + 14, o.y + 50);
        ctx.lineTo(o.x + 7, o.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7a4a21';
        ctx.fillRect(o.x + 2, o.y + 48, 10, 12);
      }
    }
    ctx.restore();
  }

  function drawPickup(pk) {
    const bobY = pk.y + Math.sin(pk.bob) * 4;
    ctx.save();
    if (pk.kind === 'corn') {
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.ellipse(pk.x + 15, bobY + 22, 10, 18, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6fa03c';
      ctx.beginPath();
      ctx.moveTo(pk.x + 5, bobY + 34);
      ctx.lineTo(pk.x + 15, bobY + 44);
      ctx.lineTo(pk.x + 25, bobY + 34);
      ctx.closePath();
      ctx.fill();
    } else if (pk.kind === 'feather') {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(pk.x + 15, bobY + 20, 8, 18, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8a33d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pk.x + 15, bobY + 4);
      ctx.lineTo(pk.x + 15, bobY + 36);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#d98e32';
      ctx.beginPath();
      ctx.moveTo(pk.x + 2, bobY + 22);
      ctx.lineTo(pk.x + 17, bobY + 4);
      ctx.lineTo(pk.x + 32, bobY + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.beginPath();
      ctx.arc(pk.x + 17, bobY + 20, 9, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHaystack(hay) {
    ctx.fillStyle = '#e0aa3e';
    ctx.beginPath();
    ctx.moveTo(hay.x, GROUND_Y);
    ctx.quadraticCurveTo(hay.x + hay.width / 2, GROUND_Y - hay.height - 26, hay.x + hay.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b57f1f';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(hay.x + (hay.width * i) / 4, GROUND_Y - 8);
      ctx.quadraticCurveTo(hay.x + (hay.width * i) / 4, GROUND_Y - hay.height * 0.6, hay.x + (hay.width * i) / 4 + 8, GROUND_Y - hay.height - 10);
      ctx.stroke();
    }
    if (!hay.used) {
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('HIDE ↓', hay.x + 22, GROUND_Y - hay.height - 8);
    }
  }

  function drawShield(state) {
    if (!state.shield) return;
    const p = state.player;
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(TURKEY_X + 34, p.y + 28, 48, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawHud(state, best) {
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(20,16,12,0.55)';
    roundRect(ctx, 16, 14, 660, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 32, 42);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${Math.floor(state.metres)} m`, 32, 68);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(STAGES[state.stage].name, 250, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`BEST ${best}`, 250, 68);
    // Feathers (lives).
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.feathers ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(560 + i * 34, 44, 8, 16, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Escape progress: turkey marker, farmer marker, forest gate.
    ctx.fillStyle = 'rgba(20,16,12,0.55)';
    roundRect(ctx, 16, 90, 560, 26, 13);
    ctx.fill();
    const progress = Math.min(1, state.metres / ESCAPE_METRES);
    ctx.fillStyle = '#7bc96f';
    roundRect(ctx, 20, 94, 552 * progress, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#7bc96f';
    ctx.beginPath();
    ctx.arc(20 + 552 * progress, 103, 7, 0, Math.PI * 2);
    ctx.fill();
    // The forest gate at the end of the bar: a little pine tree.
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(566, 94);
    ctx.lineTo(574, 108);
    ctx.lineTo(558, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(563, 108, 6, 5);
    // Farmer gap meter.
    ctx.fillStyle = 'rgba(20,16,12,0.55)';
    roundRect(ctx, 700, 14, 300, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('FARMER', 714, 40);
    const gapRatio = state.gap / 230;
    ctx.fillStyle = gapRatio > 0.5 ? '#7bc96f' : gapRatio > 0.25 ? '#ffd23f' : '#ff3b2f';
    roundRect(ctx, 800, 24, 180 * gapRatio, 16, 8);
    ctx.fill();
    // Toast message.
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(20,16,12,0.7)';
      const w = ctx.measureText(state.message).width + 32;
      roundRect(ctx, (VIEW.width - w) / 2, 140, w, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(state.message, (VIEW.width - w) / 2 + 16, 164);
    }
    // Controls hint, small.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '14px sans-serif';
    ctx.fillText('SPACE jump ×2 · ↓ slide / hide · P pause · M mute', 16, VIEW.height - 14);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,18,8,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOBBLE DASH', VIEW.width / 2, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', VIEW.width / 2, 258);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('The farmer wants you for dinner. Run 1000 m to the woods —', VIEW.width / 2, 310);
    ctx.fillText('jump the fences, slide the washing lines, dodge the knives and the oven.', VIEW.width / 2, 338);
    // Start button.
    ctx.fillStyle = '#e8722a';
    roundRect(ctx, VIEW.width / 2 - 190, 380, 380, 64, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('START THE ESCAPE', VIEW.width / 2, 421);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SPACE / ↑ / click — jump (twice in the air)      ↓ — slide, or hide in a haystack', VIEW.width / 2, 480);
    ctx.fillText('Corn +50 · Pie +250 · Golden feather saves you once', VIEW.width / 2, 506);
    if (best > 0) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 548);
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,12,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 340);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P or click to keep running', VIEW.width / 2, 390);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawEnd(state, best, escaped) {
    ctx.save();
    ctx.fillStyle = escaped ? 'rgba(20,60,25,0.55)' : 'rgba(60,12,8,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = '#7bc96f';
      ctx.font = 'bold 84px sans-serif';
      ctx.fillText('ESCAPED!', VIEW.width / 2, 220);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('You slipped out the kitchen window and into the woods.', VIEW.width / 2, 272);
      ctx.fillText('No turkey dinner this Thanksgiving!', VIEW.width / 2, 306);
    } else {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = 'bold 84px sans-serif';
      ctx.fillText('CAUGHT!', VIEW.width / 2, 220);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('The farmer got you. Dinner is served... almost.', VIEW.width / 2, 272);
      ctx.fillText('Run again — the woods are only 1000 m away.', VIEW.width / 2, 306);
    }
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Score ${Math.floor(state.score)}   ·   ${Math.floor(state.metres)} m   ·   Best ${best}`, VIEW.width / 2, 380);
    ctx.fillStyle = '#e8722a';
    roundRect(ctx, VIEW.width / 2 - 190, 430, 380, 64, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('RUN AGAIN', VIEW.width / 2, 471);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Press R, Space or click to restart', VIEW.width / 2, 530);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function draw(state, screen, best) {
    ctx.setTransform(scale.x, 0, 0, scale.y, offsetX, 0);
    sky(state);
    background(state);
    ground(state);
    for (const hay of state.haystacks) if (hay.active) drawHaystack(hay);
    for (const o of state.obstacles) if (o.active) drawObstacle(o);
    for (const k of state.knives) if (k.active && k.falling) drawObstacle(k);
    for (const pk of state.pickups) if (pk.active) drawPickup(pk);
    drawFarmer(state);
    drawTurkey(state, TURKEY_X, state.player.y, state.player.sliding, state.player.hidden, state.player.runPhase);
    drawShield(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_CAUGHT) drawEnd(state, best, false);
    if (screen === SCREEN_ESCAPED) drawEnd(state, best, true);
  }

  return { draw, resize };
}
