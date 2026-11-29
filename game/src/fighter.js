// One fighter: physics, state machine and moves. A fighter is a plain object
// with a character definition; the world owns rounds, the combat module owns
// hit resolution, and this module owns how a body moves and attacks.
import { FIELD, GRAVITY, STEP, MAX_HP, MAX_METER, PROJECTILE_COST } from './config.js';

export const FIGHTER_IDLE = 'idle';
export const FIGHTER_WALK = 'walk';
export const FIGHTER_JUMP = 'jump';
export const FIGHTER_DASH = 'dash';
export const FIGHTER_ATTACK = 'attack';
export const FIGHTER_HIT = 'hit';
export const FIGHTER_BLOCK = 'block';
export const FIGHTER_KO = 'ko';
export const FIGHTER_WIN = 'win';

export function createFighter(charDef, side, x) {
  return {
    char: charDef,
    side, // 1 = left player, -1 = right player
    facing: side,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    hp: MAX_HP,
    meter: 0,
    roundsWon: 0,
    state: FIGHTER_IDLE,
    stateT: 0,
    attackKind: null,
    attackHasHit: false,
    blocking: false,
    onGround: true,
    jumpsUsed: 0,
    projectileCooldown: 0,
    combo: 0,
    comboT: 0,
    damageDealt: 0,
    hitsLanded: 0,
    maxCombo: 0,
    walkPhase: 0,
    flashT: 0,
  };
}

export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = FIELD.groundY;
  f.vx = 0;
  f.vy = 0;
  f.hp = MAX_HP;
  f.meter = 0;
  f.state = FIGHTER_IDLE;
  f.stateT = 0;
  f.attackKind = null;
  f.attackHasHit = false;
  f.blocking = false;
  f.onGround = true;
  f.jumpsUsed = 0;
  f.projectileCooldown = 0;
  f.combo = 0;
  f.comboT = 0;
  f.flashT = 0;
}

function startAttack(f, kind) {
  f.state = FIGHTER_ATTACK;
  f.stateT = 0;
  f.attackKind = kind;
  f.attackHasHit = false;
  f.vx = 0;
}

function moveOf(f, kind) {
  if (kind === 'jab') return f.char.jab;
  if (kind === 'kick') return f.char.kick;
  return f.char.sweep;
}

/** Advance one fighter one fixed step. `pad` is this fighter's input (or the
 * CPU's synthetic pad). Returns an event string the world reacts to, or null. */
export function stepFighter(f, pad, foe, dt) {
  f.stateT += dt;
  if (f.flashT > 0) f.flashT -= dt;
  if (f.projectileCooldown > 0) f.projectileCooldown -= dt;
  if (f.comboT > 0) {
    f.comboT -= dt;
    if (f.comboT <= 0) f.combo = 0;
  }

  const dead = f.state === FIGHTER_KO || f.state === FIGHTER_WIN;
  if (dead) {
    f.vx = 0;
    return null;
  }

  // Face the foe while standing on the ground.
  if (f.onGround && f.state !== FIGHTER_ATTACK && f.state !== FIGHTER_HIT) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  const busy = f.state === FIGHTER_ATTACK || f.state === FIGHTER_HIT;
  const move = moveOf(f, f.attackKind);

  if (f.state === FIGHTER_ATTACK && f.stateT >= move.startup + move.recover) {
    f.state = FIGHTER_IDLE;
    f.stateT = 0;
    f.attackKind = null;
  }
  if (f.state === FIGHTER_HIT && f.stateT >= 0.28) {
    f.state = FIGHTER_IDLE;
    f.stateT = 0;
  }
  if (f.state === FIGHTER_DASH && f.stateT >= 0.16) {
    f.state = FIGHTER_IDLE;
    f.stateT = 0;
  }

  const stillBusy = f.state === FIGHTER_ATTACK || f.state === FIGHTER_HIT || f.state === FIGHTER_DASH;

  // --- input (only when free) ---
  if (!stillBusy) {
    const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
    f.blocking = pad.down && f.onGround;
    if (f.blocking) {
      f.state = FIGHTER_BLOCK;
      f.vx = 0;
    } else if (dir !== 0) {
      f.vx = dir * f.char.speed;
      f.state = f.onGround ? FIGHTER_WALK : f.state;
      f.walkPhase += dt * 11;
    } else {
      f.vx = 0;
      if (f.onGround) f.state = FIGHTER_IDLE;
    }

    if (pad.dashPressed && f.onGround && f.state !== FIGHTER_DASH) {
      f.state = FIGHTER_DASH;
      f.stateT = 0;
      f.vx = f.facing * f.char.speed * 2.4;
    }
    if (pad.upPressed) {
      if (f.onGround) {
        f.vy = -f.char.jumpVel;
        f.onGround = false;
        f.jumpsUsed = 1;
        f.state = FIGHTER_JUMP;
        return 'jump';
      }
      if (f.char.doubleJump && f.jumpsUsed === 1) {
        f.vy = -f.char.jumpVel * 0.92;
        f.jumpsUsed = 2;
        return 'jump';
      }
    }
    if (f.onGround) {
      if (pad.jabPressed) startAttack(f, 'jab');
      else if (pad.kickPressed) startAttack(f, 'kick');
      else if (pad.sweepPressed) startAttack(f, 'sweep');
      else if (pad.projectilePressed && f.meter >= PROJECTILE_COST && f.projectileCooldown <= 0) {
        f.meter -= PROJECTILE_COST;
        f.projectileCooldown = 2.0;
        return 'projectile';
      } else if (pad.superPressed && f.meter >= MAX_METER) {
        f.meter = 0;
        return 'super';
      }
    } else if (pad.kickPressed && !f.attackKind) {
      // Air kick: a quick downward strike.
      startAttack(f, 'kick');
    }
  }

  // --- physics ---
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    if (f.state !== FIGHTER_ATTACK) f.state = FIGHTER_JUMP;
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= FIELD.groundY) {
    f.y = FIELD.groundY;
    f.vy = 0;
    f.onGround = true;
    f.jumpsUsed = 0;
    if (f.state === FIGHTER_JUMP) f.state = FIGHTER_IDLE;
  }
  const halfW = f.char.width / 2;
  f.x = Math.max(40 + halfW, Math.min(FIELD.width - 40 - halfW, f.x));
  return null;
}

/** Is this fighter's active attack frame overlapping the foe right now? */
export function attackHits(f, foe) {
  if (f.state !== FIGHTER_ATTACK || f.attackHasHit) return null;
  const move = moveOf(f, f.attackKind);
  if (f.stateT < move.startup) return null;
  const reach = move.range + foe.char.width / 2;
  const gap = Math.abs(foe.x - f.x);
  const inFront = Math.sign(foe.x - f.x) === f.facing || gap < f.char.width / 2;
  const verticalOk = Math.abs(foe.y - f.y) < 150;
  if (inFront && gap <= reach && verticalOk) return move;
  return null;
}

export function applyHit(victim, move, attacker) {
  const blocked = victim.blocking && victim.onGround;
  const dmg = blocked ? 1 : move.dmg;
  victim.hp = Math.max(0, victim.hp - dmg);
  victim.flashT = 0.12;
  if (!blocked) {
    victim.state = FIGHTER_HIT;
    victim.stateT = 0;
    victim.vx = Math.sign(victim.x - attacker.x) * move.knock;
    victim.y -= 0;
  }
  attacker.hitsLanded += 1;
  attacker.damageDealt += dmg;
  attacker.combo += 1;
  attacker.comboT = 1.2;
  if (attacker.combo > attacker.maxCombo) attacker.maxCombo = attacker.combo;
  attacker.meter = Math.min(MAX_METER, attacker.meter + (blocked ? 2 : 6));
  victim.meter = Math.min(MAX_METER, victim.meter + (blocked ? 1 : 4));
  return { dmg, blocked, ko: victim.hp <= 0 };
}

export function markAttackHit(f) {
  f.attackHasHit = true;
}
