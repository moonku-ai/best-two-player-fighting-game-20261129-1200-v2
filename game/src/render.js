// All drawing: stage, fighters, HUD and every screen. Nothing here mutates
// game state — it only paints what the world hands it.
import { FIELD, CHARACTERS, STAGES, CPU_DIFFICULTY, MAX_HP, MAX_METER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_INTRO = 'intro';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';
export const SCREEN_PAUSED = 'paused';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', font = 'bold', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${font} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawSkyline(ctx, stage, t) {
  const W = FIELD.width;
  const horizon = 560;
  // Sun with halo.
  const sunX = 640;
  const sunY = stage.sunY;
  const grad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  grad.addColorStop(0, stage.sun);
  grad.addColorStop(0.35, stage.sun + 'cc');
  grad.addColorStop(1, stage.sun + '00');
  ctx.fillStyle = grad;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  // Drifting birds.
  ctx.strokeStyle = 'rgba(20,12,40,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = ((t * 12 + i * 330) % (W + 200)) - 100;
    const by = 120 + i * 34 + Math.sin(t * 1.4 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by);
    ctx.stroke();
  }
  // Far silhouettes, parallax-slow.
  ctx.fillStyle = 'rgba(26,16,52,0.55)';
  const far = stage.decor === 'sea' ? [] : [80, 190, 320, 470, 640, 800, 950, 1100];
  for (const bx of far) {
    const h = 90 + ((bx * 7) % 90);
    ctx.fillRect(bx, horizon - h, 90, h);
    ctx.fillRect(bx + 30, horizon - h - 26, 30, 26);
  }
  if (stage.decor === 'sea') {
    ctx.fillStyle = 'rgba(20,40,70,0.8)';
    for (let i = 0; i < 5; i += 1) {
      const wy = 470 + i * 22;
      ctx.fillRect(0, wy, W, 5 + (i % 2));
    }
    // Sun shimmer on the water: broken horizontal dashes, not a solid block.
    for (let i = 0; i < 6; i += 1) {
      const wy = 478 + i * 16;
      const wob = Math.sin(t * 1.2 + i * 1.7) * 10;
      ctx.fillStyle = `rgba(255,180,90,${0.5 - i * 0.06})`;
      ctx.fillRect(sunX - 34 + wob * 0.4, wy, 68 - i * 6, 4);
    }
  }
  if (stage.decor === 'temple') {
    ctx.fillStyle = 'rgba(24,16,44,0.65)';
    for (const bx of [140, 520, 900]) {
      ctx.fillRect(bx, horizon - 150, 110, 150);
      ctx.beginPath();
      ctx.moveTo(bx - 12, horizon - 150);
      ctx.lineTo(bx + 55, horizon - 195);
      ctx.lineTo(bx + 122, horizon - 150);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawGround(ctx, stage) {
  const g = FIELD.groundY;
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, g, FIELD.width, 10);
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, g + 10, FIELD.width, FIELD.height - g - 10);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, g + 10, FIELD.width, 2);
  // Arena edge lines.
  ctx.fillStyle = stage.accent;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(40, g, 4, 90);
  ctx.fillRect(FIELD.width - 44, g, 4, 90);
  ctx.globalAlpha = 1;
}

function drawStage(ctx, stage, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.55, stage.skyMid);
  sky.addColorStop(1, stage.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Stars in the upper sky.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 173) % FIELD.width;
    const sy = (i * 97) % 220;
    ctx.globalAlpha = 0.25 + ((i * 37) % 50) / 100;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  drawSkyline(ctx, stage, t);
  drawGround(ctx, stage);
}

function limb(ctx, x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, f, t) {
  const c = f.char;
  const h = c.height;
  const w = c.width;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + f.side) * 2 : 0;
  const flash = f.flashT > 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Lying on the ground, head toward the centre.
    ctx.rotate(f.facing * -Math.PI / 2 * 0.9);
    ctx.translate(0, -6);
  } else {
    ctx.scale(f.facing, 1);
  }

  const hipY = -h * 0.52 + bob;
  const shoulderY = -h * 0.78 + bob;
  const headY = -h * 0.92 + bob;
  const skin = '#e8b98a';
  const darkSkin = '#c98f5f';

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legColor = c.dark;
  if (f.state === 'attack' && f.attackKind === 'sweep') {
    limb(ctx, 0, hipY, -w * 0.5, -6, legColor, 11);
    limb(ctx, 0, hipY, w * 0.9, -h * 0.12, legColor, 11);
  } else if (f.state === 'attack' && f.attackKind === 'kick') {
    limb(ctx, 0, hipY, -w * 0.35, -4, legColor, 11);
    limb(ctx, 0, hipY + 4, w * 1.05, -h * 0.45, legColor, 12);
  } else if (f.state === 'jump') {
    limb(ctx, 0, hipY, -w * 0.3, -h * 0.18, legColor, 11);
    limb(ctx, 0, hipY, w * 0.35, -h * 0.12, legColor, 11);
  } else {
    limb(ctx, 0, hipY, -w * 0.28 + walkSwing, 0, legColor, 11);
    limb(ctx, 0, hipY, w * 0.28 - walkSwing, 0, legColor, 11);
  }

  // Torso: distinct silhouette per fighter.
  ctx.fillStyle = c.color;
  const lean = f.state === 'hit' ? -0.18 : f.state === 'attack' ? 0.14 : 0;
  ctx.save();
  ctx.translate(0, shoulderY);
  ctx.rotate(lean);
  if (c.id === 'guntur') {
    // Broad shoulders.
    rr(ctx, -w * 0.62, -h * 0.16, w * 1.24, h * 0.34, 12);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(-w * 0.62, -h * 0.02, w * 1.24, 8);
  } else if (c.id === 'rin' || c.id === 'bayu') {
    // Slim torso with sash.
    rr(ctx, -w * 0.42, -h * 0.18, w * 0.84, h * 0.36, 10);
    ctx.fill();
    ctx.fillStyle = c.glow;
    ctx.fillRect(-w * 0.42, -h * 0.04, w * 0.84, 6);
  } else {
    rr(ctx, -w * 0.5, -h * 0.17, w, h * 0.35, 11);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(-w * 0.5, -h * 0.03, w, 7);
  }
  ctx.restore();

  // Back arm.
  const armY = shoulderY + 4;
  limb(ctx, -4, armY, -w * 0.5, armY + h * 0.16, c.dark, 9);

  // Front arm by pose.
  if (f.state === 'attack' && f.attackKind === 'jab') {
    limb(ctx, 4, armY, w * 1.05, armY + 2, skin, 10);
  } else if (f.state === 'block') {
    limb(ctx, 4, armY, w * 0.55, armY - h * 0.08, skin, 10);
    limb(ctx, 4, armY + 8, w * 0.5, armY + h * 0.1, darkSkin, 10);
  } else if (f.state === 'win') {
    limb(ctx, 4, armY, w * 0.4, armY - h * 0.34, skin, 10);
  } else if (f.state === 'attack') {
    limb(ctx, 4, armY, w * 0.8, armY + h * 0.1, skin, 10);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : Math.sin(t * 3) * 2;
    limb(ctx, 4, armY, w * 0.5, armY + h * 0.16 + swing, skin, 10);
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(6, headY, h * 0.11, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1226';
  ctx.beginPath();
  ctx.arc(6 + h * 0.055, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Hair / accessory per fighter.
  ctx.fillStyle = c.color;
  if (c.id === 'kala') {
    ctx.beginPath();
    ctx.moveTo(-6, headY - 6);
    ctx.lineTo(2, headY - h * 0.22);
    ctx.lineTo(12, headY - h * 0.12);
    ctx.lineTo(18, headY - h * 0.2);
    ctx.lineTo(16, headY - 4);
    ctx.closePath();
    ctx.fill();
  } else if (c.id === 'rin') {
    ctx.fillRect(-8, headY - h * 0.1, 26, 5);
    // Flowing scarf.
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, headY + 4);
    const wave = Math.sin(t * 5 + f.side) * 6;
    ctx.quadraticCurveTo(-w * 0.7, headY + 10 + wave, -w * 1.1, headY + 16 + wave);
    ctx.stroke();
  } else if (c.id === 'guntur') {
    ctx.beginPath();
    ctx.moveTo(-8, headY - 4);
    ctx.lineTo(0, headY - h * 0.2);
    ctx.lineTo(6, headY - h * 0.08);
    ctx.lineTo(12, headY - h * 0.22);
    ctx.lineTo(18, headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.glow;
    ctx.fillRect(-8, headY - 2, 26, 3);
  } else {
    // BAYU: headband + sash tail.
    ctx.fillStyle = c.glow;
    ctx.fillRect(-8, headY - h * 0.09, 26, 4);
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 4);
    const wave2 = Math.sin(t * 6 + f.side * 2) * 7;
    ctx.quadraticCurveTo(-w * 0.8, headY + 2 + wave2, -w * 1.2, headY + 8 + wave2);
    ctx.stroke();
  }

  // Hit flash.
  if (flash) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6, headY, h * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Shadow.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, FIELD.groundY + 8, w * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProjectiles(ctx, combat) {
  for (const pr of combat.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.size * 1.6);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, pr.color);
    grad.addColorStop(1, pr.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, pr.size * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(0, 0, pr.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, combat) {
  for (const pt of combat.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawNumbers(ctx, combat) {
  for (const n of combat.numbers) {
    const a = Math.max(0, n.life / n.maxLife);
    text(ctx, n.text, n.x, n.y, n.big ? 34 : 24, n.color, 'center', 'bold', a);
  }
}

function hpBar(ctx, x, y, w, frac, ghostFrac, color, flip) {
  ctx.fillStyle = 'rgba(10,8,20,0.85)';
  rr(ctx, x, y, w, 22, 6);
  ctx.fill();
  const gx = flip ? x + w - w * ghostFrac : x;
  ctx.fillStyle = '#e8e4d8';
  ctx.fillRect(gx, y + 3, w * ghostFrac, 16);
  const fx = flip ? x + w - w * frac : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd27d');
  ctx.fillStyle = grad;
  ctx.fillRect(fx, y + 3, w * frac, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 22, 6);
  ctx.stroke();
}

function meterBar(ctx, x, y, w, frac, color, flip, ready) {
  ctx.fillStyle = 'rgba(10,8,20,0.85)';
  rr(ctx, x, y, w, 12, 5);
  ctx.fill();
  const fx = flip ? x + w - w * frac : x;
  ctx.fillStyle = ready ? '#ffe08a' : color;
  if (frac > 0) ctx.fillRect(fx, y + 2, w * frac, 8);
  ctx.strokeStyle = ready ? '#ffe08a' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 12, 5);
  ctx.stroke();
  if (ready) text(ctx, 'JURUS SIAP', flip ? x + w : x, y + 26, 13, '#ffe08a', flip ? 'right' : 'left');
}

function drawHud(ctx, s) {
  const p1 = s.p1;
  const p2 = s.p2;
  // Name plates.
  text(ctx, p1.char.name, 40, 28, 26, p1.char.color, 'left');
  text(ctx, p1.char.epithet.toUpperCase(), 40, 52, 12, '#d8cfe8', 'left', 'normal');
  text(ctx, p2.char.name, 1240, 28, 26, p2.char.color, 'right');
  text(ctx, p2.char.epithet.toUpperCase(), 1240, 52, 12, '#d8cfe8', 'right', 'normal');
  // HP bars.
  hpBar(ctx, 40, 62, 480, p1.hp / MAX_HP, (p1.ghostHp ?? p1.hp) / MAX_HP, p1.char.color, false);
  hpBar(ctx, 760, 62, 480, p2.hp / MAX_HP, (p2.ghostHp ?? p2.hp) / MAX_HP, p2.char.color, true);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd27d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(52 + i * 24, 100, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd27d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1228 - i * 24, 100, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Super meters.
  meterBar(ctx, 40, 116, 300, p1.meter / MAX_METER, p1.char.color, false, p1.meter >= MAX_METER);
  meterBar(ctx, 940, 116, 300, p2.meter / MAX_METER, p2.char.color, true, p2.meter >= MAX_METER);
  text(ctx, p1.char.superMove.name.toUpperCase(), 40, 148, 11, '#cbbfe0', 'left', 'normal');
  text(ctx, p2.char.superMove.name.toUpperCase(), 1240, 148, 11, '#cbbfe0', 'right', 'normal');
  // Timer.
  ctx.fillStyle = 'rgba(10,8,20,0.85)';
  ctx.beginPath();
  ctx.arc(640, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(640, 78, 34, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, String(Math.max(0, Math.ceil(s.timer))), 640, 79, 30, '#ffe8b0');
  text(ctx, `RONDE ${s.round}`, 640, 130, 13, '#d8cfe8', 'center', 'normal');
  // Combo popups.
  if (p1.combo >= 2) {
    text(ctx, `${p1.combo} HIT!`, p1.x, p1.y - p1.char.height - 34, 26, '#ffe08a');
    text(ctx, 'KOMBO', p1.x, p1.y - p1.char.height - 10, 12, '#ffd27d', 'center', 'normal');
  }
  if (p2.combo >= 2) {
    text(ctx, `${p2.combo} HIT!`, p2.x, p2.y - p2.char.height - 34, 26, '#ffe08a');
    text(ctx, 'KOMBO', p2.x, p2.y - p2.char.height - 10, 12, '#ffd27d', 'center', 'normal');
  }
  // Footer: stage + mode + mute.
  text(ctx, `${s.stage.name} · ${s.mode === 'cpu' ? '1P vs CPU' : '2 PEMAIN'}${s.mode === 'cpu' ? ` · ${CPU_DIFFICULTY[s.difficulty].name}` : ''}`, 40, 700, 12, '#b9aec9', 'left', 'normal');
  text(ctx, 'U = suara', 1240, 700, 12, '#b9aec9', 'right', 'normal');
}

function drawAnnounce(ctx, s) {
  if (!s.announce) return;
  const a = s.announce;
  const progress = 1 - a.t / a.dur;
  const scale = progress < 0.15 ? 0.6 + (progress / 0.15) * 0.4 : 1;
  const alpha = a.t < 0.3 ? a.t / 0.3 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 84px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  ctx.strokeText(a.text, 0, 0);
  ctx.fillStyle = a.color || '#ffe08a';
  ctx.fillText(a.text, 0, 0);
  if (a.sub) {
    ctx.font = '24px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(a.sub, 0, 62);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(a.sub, 0, 62);
  }
  ctx.restore();
}

function drawTitle(ctx, s, t) {
  drawStage(ctx, s.stage, t);
  ctx.fillStyle = 'rgba(12,8,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'ARENA', 640, 150, 110, '#ffb347', 'center', 'bold');
  text(ctx, 'SENJA', 640, 252, 110, '#ff7a2f', 'center', 'bold');
  text(ctx, 'DUEL EMPAT PETARUNG', 640, 330, 26, '#e8ddff');
  text(ctx, 'Empat petarung. Tiga arena. Satu juara senja.', 640, 366, 16, '#cbbfe0', 'center', 'normal');
  // Mode options.
  const modes = ['1 PEMAIN vs CPU', '2 PEMAIN — SATU LAYAR'];
  modes.forEach((m, i) => {
    const y = 440 + i * 62;
    const active = s.titleCursor === i;
    ctx.fillStyle = active ? 'rgba(255,122,47,0.9)' : 'rgba(20,14,40,0.8)';
    rr(ctx, 440, y - 24, 400, 48, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd27d' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, 440, y - 24, 400, 48, 10);
    ctx.stroke();
    text(ctx, m, 640, y + 1, 20, active ? '#1c1226' : '#f2ead9');
  });
  if (s.titleCursor === 0) {
    text(ctx, 'TINGKAT CPU', 640, 578, 13, '#cbbfe0', 'center', 'normal');
    CPU_DIFFICULTY.forEach((d, i) => {
      const x = 520 + i * 120;
      const active = s.difficulty === i;
      ctx.fillStyle = active ? '#b78cff' : 'rgba(20,14,40,0.8)';
      rr(ctx, x - 52, 592, 104, 34, 8);
      ctx.fill();
      text(ctx, d.name, x, 610, 15, active ? '#1c1226' : '#f2ead9');
    });
  }
  const blink = Math.sin(t * 4) > 0;
  if (blink) text(ctx, 'ENTER — PILIH PETARUNG', 640, 660, 16, '#ffe08a');
  text(ctx, 'P1: A/D gerak · W lompat · S tahan · F/G/H serang · J jurus · K super', 640, 692, 13, '#9d93b5', 'center', 'normal');
}

function statBar(ctx, x, y, w, label, value, max, color) {
  text(ctx, label, x, y, 12, '#cbbfe0', 'left', 'normal');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, x + 90, y - 6, w, 12, 5);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillRect(x + 90, y - 6, w * (value / max), 12);
}

function drawSelect(ctx, s) {
  drawStage(ctx, s.stage, 0);
  ctx.fillStyle = 'rgba(12,8,28,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PILIH PETARUNG', 640, 56, 44, '#ffe08a');
  text(ctx, 'P1: A/D pilih · F kunci      P2: ←/→ pilih · . kunci      Enter: mulai', 640, 96, 15, '#cbbfe0', 'center', 'normal');
  const cardW = 280;
  const cardH = 300;
  const gap = 16;
  const startX = (FIELD.width - (cardW * 4 + gap * 3)) / 2;
  CHARACTERS.forEach((c, i) => {
    const x = startX + i * (cardW + gap);
    const y = 130;
    const isP1 = s.selP1 === i;
    const isP2 = s.selP2 === i;
    ctx.fillStyle = 'rgba(20,14,40,0.92)';
    rr(ctx, x, y, cardW, cardH, 14);
    ctx.fill();
    if (isP1) {
      ctx.strokeStyle = '#ff7a2f';
      ctx.lineWidth = 4;
      rr(ctx, x - 3, y - 3, cardW + 6, cardH + 6, 16);
      ctx.stroke();
    }
    if (isP2) {
      ctx.strokeStyle = '#2fd4c4';
      ctx.lineWidth = 4;
      rr(ctx, x - 7, y - 7, cardW + 14, cardH + 14, 18);
      ctx.stroke();
    }
    // Portrait swatch: fighter colours + initial.
    ctx.fillStyle = c.color;
    rr(ctx, x + 20, y + 20, cardW - 40, 120, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(x + cardW / 2, y + 80, 34, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, c.name[0], x + cardW / 2, y + 82, 44, '#ffffff');
    text(ctx, c.name, x + cardW / 2, y + 168, 30, c.color);
    text(ctx, c.epithet, x + cardW / 2, y + 196, 14, '#d8cfe8', 'center', 'normal');
    statBar(ctx, x + 20, y + 226, 130, 'CEPAT', c.stats.speed, 5, '#7ddc5a');
    statBar(ctx, x + 20, y + 250, 130, 'KUAT', c.stats.power, 5, '#ff7a2f');
    statBar(ctx, x + 20, y + 274, 130, 'JANGKAU', c.stats.range, 5, '#2fd4c4');
    text(ctx, c.projectile.name, x + cardW / 2, y + 300 - 8, 12, '#9d93b5', 'center', 'normal');
    if (s.lockedP1 && isP1) text(ctx, 'P1 SIAP', x + cardW / 2, y + 14, 16, '#ff7a2f');
    if (s.lockedP2 && isP2) text(ctx, 'P2 SIAP', x + cardW / 2, y + 38, 16, '#2fd4c4');
  });
  // Stage row.
  const st = STAGES[s.selStage];
  text(ctx, 'ARENA', 640, 470, 13, '#cbbfe0', 'center', 'normal');
  ctx.fillStyle = 'rgba(20,14,40,0.92)';
  rr(ctx, 440, 486, 400, 64, 10);
  ctx.fill();
  ctx.strokeStyle = st.accent;
  ctx.lineWidth = 2;
  rr(ctx, 440, 486, 400, 64, 10);
  ctx.stroke();
  text(ctx, `◀  ${st.name}  ▶`, 640, 508, 22, '#ffffff');
  text(ctx, st.sub, 640, 532, 13, '#cbbfe0', 'center', 'normal');
  const bothLocked = s.lockedP1 && s.lockedP2;
  const blink = Math.sin(performance.now() / 300) > 0;
  if (bothLocked && blink) text(ctx, 'ENTER — MULAI BERTARUNG', 640, 600, 20, '#ffe08a');
  else if (!bothLocked) text(ctx, 'Kunci kedua petarung untuk mulai', 640, 600, 16, '#9d93b5', 'center', 'normal');
  text(ctx, 'W/S (P1) ganti arena · Esc kembali ke menu', 640, 640, 13, '#9d93b5', 'center', 'normal');
}

function drawMatchEnd(ctx, s) {
  const w = s.winner;
  ctx.fillStyle = 'rgba(12,8,28,0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, `${w.char.name} MENANG!`, 640, 150, 72, w.char.color);
  text(ctx, `${w.char.epithet} · ${s.p1.roundsWon} — ${s.p2.roundsWon}`, 640, 210, 22, '#e8ddff', 'center', 'normal');
  // Stats table.
  const rows = [
    ['Pukulan mendarat', `${s.p1.hitsLanded}`, `${s.p2.hitsLanded}`],
    ['Damage total', `${s.p1.damageDealt}`, `${s.p2.damageDealt}`],
    ['Kombo terbesar', `${s.p1.maxCombo} hit`, `${s.p2.maxCombo} hit`],
    ['Waktu tanding', `${Math.round(s.stats.matchTime)} dtk`, `${Math.round(s.stats.matchTime)} dtk`],
  ];
  ctx.fillStyle = 'rgba(20,14,40,0.92)';
  rr(ctx, 390, 250, 500, 200, 12);
  ctx.fill();
  text(ctx, `${s.p1.char.name}  vs  ${s.p2.char.name}`, 640, 278, 18, '#e8ddff', 'center');
  rows.forEach((r, i) => {
    const y = 308 + i * 34;
    text(ctx, r[0], 420, y, 15, '#cbbfe0', 'left', 'normal');
    text(ctx, r[1], 620, y, 16, s.p1.char.color, 'right');
    text(ctx, r[2], 660, y, 16, s.p2.char.color, 'left');
  });
  const blink = Math.sin(performance.now() / 300) > 0;
  if (blink) text(ctx, 'ENTER — TANDING ULANG · ESC — MENU', 640, 510, 18, '#ffe08a');
  text(ctx, 'Terima kasih sudah bertarung di Arena Senja', 640, 560, 14, '#9d93b5', 'center', 'normal');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.scale(dpr, dpr);

  return {
    draw(s, t) {
      ctx.save();
      // Screen shake from trauma.
      if (s.combat && s.combat.trauma > 0 && s.screen !== SCREEN_TITLE) {
        const mag = s.combat.trauma * s.combat.trauma * 14;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      const screen = s.screen;
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, s, t);
      } else if (screen === SCREEN_SELECT) {
        drawSelect(ctx, s);
      } else {
        drawStage(ctx, s.stage, t);
        drawProjectiles(ctx, s.combat);
        // Draw the farther fighter first.
        const order = s.p1.x < s.p2.x ? [s.p1, s.p2] : [s.p2, s.p1];
        drawFighter(ctx, order[0], t);
        drawFighter(ctx, order[1], t);
        drawParticles(ctx, s.combat);
        drawNumbers(ctx, s.combat);
        drawHud(ctx, s);
        if (screen === SCREEN_MATCH_END) drawMatchEnd(ctx, s);
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(12,8,28,0.7)';
          ctx.fillRect(0, 0, FIELD.width, FIELD.height);
          text(ctx, 'JEDA', 640, 330, 72, '#ffe08a');
          text(ctx, 'Esc / P — lanjutkan', 640, 400, 18, '#e8ddff', 'center', 'normal');
        }
        drawAnnounce(ctx, s);
      }
      ctx.restore();
    },
  };
}
