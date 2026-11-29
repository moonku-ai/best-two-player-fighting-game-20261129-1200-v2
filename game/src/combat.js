// Combat: projectiles, hit resolution, particles and damage numbers.
// Fighters own their bodies; this module owns everything that flies between them.
import { FIELD, STEP, MAX_METER } from './config.js';
import { attackHits, applyHit, markAttackHit, FIGHTER_KO, FIGHTER_WIN } from './fighter.js';

export function createCombat(random) {
  return {
    random,
    projectiles: [],
    particles: [],
    numbers: [],
    hitStop: 0,
    trauma: 0,
    slowmo: 0,
  };
}

export function spawnProjectile(combat, owner, foe) {
  const p = owner.char.projectile;
  combat.projectiles.push({
    x: owner.x + owner.facing * (owner.char.width / 2 + 20),
    y: owner.y - owner.char.height * 0.62,
    vx: owner.facing * p.speed,
    dmg: p.dmg,
    size: p.size,
    color: p.color,
    owner,
    foe,
    life: 2.2,
  });
}

export function spawnSuper(combat, owner, foe) {
  // A wide wave that sweeps the whole arena from the caster.
  combat.projectiles.push({
    x: owner.x + owner.facing * 60,
    y: owner.y - owner.char.height * 0.6,
    vx: owner.facing * 900,
    dmg: owner.char.superMove.dmg,
    size: 34,
    color: owner.char.glow,
    owner,
    foe,
    life: 1.6,
    isSuper: true,
  });
  combat.trauma = Math.min(1, combat.trauma + 0.55);
  burst(combat, owner.x + owner.facing * 70, owner.y - 70, owner.char.glow, 26, 340);
}

export function burst(combat, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    if (combat.particles.length > 420) return;
    const a = combat.random.range(0, Math.PI * 2);
    const v = combat.random.range(speed * 0.3, speed);
    combat.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      life: combat.random.range(0.25, 0.6),
      maxLife: 0.6,
      size: combat.random.range(2, 6),
      color,
      gravity: 500,
    });
  }
}

export function addNumber(combat, x, y, text, color, big = false) {
  if (combat.numbers.length > 24) combat.numbers.shift();
  combat.numbers.push({ x, y, text, color, big, life: 0.8, maxLife: 0.8 });
}

/** Resolve one fixed step of combat. Returns 'ko' with the loser, or null. */
export function stepCombat(combat, p1, p2, onEvent) {
  if (combat.hitStop > 0) {
    combat.hitStop -= STEP;
    return null;
  }
  const dt = combat.slowmo > 0 ? STEP * 0.35 : STEP;
  if (combat.slowmo > 0) combat.slowmo -= STEP;

  // Melee hits, both directions.
  for (const [att, vic] of [[p1, p2], [p2, p1]]) {
    const move = attackHits(att, vic);
    if (move) {
      markAttackHit(att);
      const res = applyHit(vic, move, att);
      combat.hitStop = move.hitstop;
      combat.trauma = Math.min(1, combat.trauma + (res.dmg >= 9 ? 0.35 : 0.18));
      const hx = vic.x - Math.sign(vic.x - att.x) * vic.char.width * 0.4;
      const hy = vic.y - vic.char.height * 0.6;
      burst(combat, hx, hy, res.blocked ? '#9fb4c8' : att.char.glow, res.blocked ? 6 : 14, 300);
      addNumber(combat, hx, hy - 14, res.blocked ? 'BLOCK' : String(res.dmg), res.blocked ? '#cfe3ef' : '#ffe08a', res.dmg >= 11);
      onEvent(res.blocked ? 'block' : 'hit', { dmg: res.dmg, attacker: att, victim: vic });
      if (res.ko) {
        vic.state = FIGHTER_KO;
        vic.stateT = 0;
        att.state = FIGHTER_WIN;
        att.stateT = 0;
        combat.slowmo = 1.1;
        combat.trauma = 1;
        burst(combat, vic.x, vic.y - 70, '#ff5a3c', 40, 520);
        onEvent('ko', { winner: att, loser: vic });
        return { ko: true, winner: att, loser: vic };
      }
    }
  }

  // Projectiles.
  for (let i = combat.projectiles.length - 1; i >= 0; i -= 1) {
    const pr = combat.projectiles[i];
    pr.x += pr.vx * dt;
    pr.life -= dt;
    const foe = pr.foe;
    const hit = Math.abs(pr.x - foe.x) < foe.char.width / 2 + pr.size
      && Math.abs(pr.y - (foe.y - foe.char.height * 0.55)) < foe.char.height * 0.6;
    if (hit && foe.state !== FIGHTER_KO) {
      const res = applyHit(foe, { dmg: pr.dmg, knock: pr.isSuper ? 520 : 200, hitstop: 0.06 }, pr.owner);
      combat.hitStop = 0.06;
      combat.trauma = Math.min(1, combat.trauma + 0.25);
      burst(combat, pr.x, pr.y, pr.color, 16, 320);
      addNumber(combat, pr.x, pr.y - 16, res.blocked ? 'BLOCK' : String(res.dmg), res.blocked ? '#cfe3ef' : '#ffe08a');
      onEvent(res.blocked ? 'block' : 'hit', { dmg: res.dmg, attacker: pr.owner, victim: foe });
      combat.projectiles.splice(i, 1);
      if (res.ko) {
        foe.state = FIGHTER_KO;
        foe.stateT = 0;
        pr.owner.state = FIGHTER_WIN;
        pr.owner.stateT = 0;
        combat.slowmo = 1.1;
        combat.trauma = 1;
        onEvent('ko', { winner: pr.owner, loser: foe });
        return { ko: true, winner: pr.owner, loser: foe };
      }
      continue;
    }
    if (pr.life <= 0 || pr.x < -60 || pr.x > FIELD.width + 60) combat.projectiles.splice(i, 1);
  }

  // Particles and numbers decay.
  for (let i = combat.particles.length - 1; i >= 0; i -= 1) {
    const pt = combat.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { combat.particles.splice(i, 1); continue; }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  for (let i = combat.numbers.length - 1; i >= 0; i -= 1) {
    const n = combat.numbers[i];
    n.life -= dt;
    n.y -= 42 * dt;
    if (n.life <= 0) combat.numbers.splice(i, 1);
  }
  if (combat.trauma > 0) combat.trauma = Math.max(0, combat.trauma - dt * 1.6);
  return null;
}

export function clearCombat(combat) {
  combat.projectiles.length = 0;
  combat.particles.length = 0;
  combat.numbers.length = 0;
  combat.hitStop = 0;
  combat.slowmo = 0;
  combat.trauma = 0;
}
