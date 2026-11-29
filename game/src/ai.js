// CPU opponent: a readable state machine, not a reaction-perfect bot.
// It approaches, attacks in range, blocks sometimes, throws a projectile
// when far, and makes mistakes on purpose — tuned per difficulty.
import { PROJECTILE_COST, MAX_METER } from './config.js';

export function createCpu(difficulty, random) {
  return {
    difficulty,
    random,
    plan: 'approach',
    planT: 0,
    thinkT: 0,
    holdBlock: 0,
  };
}

function emptyPad() {
  return {
    left: false, right: false, up: false, down: false,
    jab: false, kick: false, sweep: false,
    projectile: false, super: false, dash: false,
    leftPressed: false, rightPressed: false, upPressed: false, downPressed: false,
    jabPressed: false, kickPressed: false, sweepPressed: false,
    projectilePressed: false, superPressed: false, dashPressed: false,
  };
}

export function stepCpu(cpu, me, foe, dt) {
  const pad = emptyPad();
  const d = cpu.difficulty;
  const r = cpu.random;
  cpu.thinkT -= dt;
  cpu.planT -= dt;

  const dist = Math.abs(foe.x - me.x);
  const dirToFoe = foe.x >= me.x ? 1 : -1;
  const inJab = dist < me.char.jab.range + 30;
  const inKick = dist < me.char.kick.range + 30;
  const inSweep = dist < me.char.sweep.range + 30;

  // Re-plan on a schedule scaled by reaction time.
  if (cpu.thinkT <= 0) {
    cpu.thinkT = d.reaction * r.range(0.7, 1.4);
    const roll = r.next();
    if (r.next() < d.mistake) {
      cpu.plan = r.pick(['approach', 'retreat', 'idle']);
    } else if (foe.state === 'attack' && dist < 200 && r.next() < d.blockChance) {
      cpu.plan = 'block';
      cpu.holdBlock = r.range(0.3, 0.7);
    } else if (dist > 420 && me.meter >= PROJECTILE_COST && me.projectileCooldown <= 0 && roll < 0.5) {
      cpu.plan = 'projectile';
    } else if (inSweep && roll < d.aggression) {
      cpu.plan = r.pick(['jab', 'kick', 'sweep', 'sweep']);
    } else if (inKick && roll < d.aggression * 0.8) {
      cpu.plan = r.pick(['jab', 'kick']);
    } else if (dist > 130) {
      cpu.plan = 'approach';
    } else {
      cpu.plan = 'retreat';
    }
    cpu.planT = r.range(0.25, 0.6);
  }

  if (cpu.holdBlock > 0) {
    cpu.holdBlock -= dt;
    pad.down = true;
    return pad;
  }

  switch (cpu.plan) {
    case 'approach':
      if (dirToFoe > 0) pad.right = true; else pad.left = true;
      if (dist > 500 && r.next() < 0.02) pad.dashPressed = true;
      break;
    case 'retreat':
      if (dirToFoe > 0) pad.left = true; else pad.right = true;
      break;
    case 'block':
      pad.down = true;
      break;
    case 'jab':
      pad.jabPressed = true;
      pad.jab = true;
      break;
    case 'kick':
      pad.kickPressed = true;
      pad.kick = true;
      break;
    case 'sweep':
      pad.sweepPressed = true;
      pad.sweep = true;
      break;
    case 'projectile':
      pad.projectilePressed = true;
      pad.projectile = true;
      break;
    default:
      break;
  }

  // Jump in sometimes when far, to keep the fight moving.
  if (dist > 300 && r.next() < 0.004) pad.upPressed = true;
  // Super the moment it is ready and the foe is in front.
  if (me.meter >= MAX_METER && dist < 420 && r.next() < 0.5) {
    pad.superPressed = true;
    pad.super = true;
  }
  return pad;
}
