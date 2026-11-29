// The match: screens, rounds, timer and stats. Fighters own their bodies,
// combat owns hits; this module owns the flow between screens.
import {
  FIELD, STEP, ROUND_TIME, ROUNDS_TO_WIN, MAX_HP, SPAWN_GAP,
  CHARACTERS, STAGES, CPU_DIFFICULTY,
} from './config.js';
import { createFighter, resetFighterForRound, stepFighter, FIGHTER_KO } from './fighter.js';
import { createCombat, stepCombat, clearCombat, spawnProjectile, spawnSuper } from './combat.js';
import { createCpu, stepCpu } from './ai.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_INTRO = 'intro';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';
export const SCREEN_PAUSED = 'paused';

export function createWorld(random, audio) {
  const world = {
    random,
    audio,
    screen: SCREEN_TITLE,
    mode: 'cpu',
    difficulty: 1,
    titleCursor: 0,
    selP1: 0,
    selP2: 1,
    selStage: 0,
    lockedP1: false,
    lockedP2: false,
    stage: STAGES[0],
    p1: createFighter(CHARACTERS[0], 1, FIELD.width / 2 - SPAWN_GAP / 2),
    p2: createFighter(CHARACTERS[1], -1, FIELD.width / 2 + SPAWN_GAP / 2),
    round: 1,
    timer: ROUND_TIME,
    announce: null,
    combat: createCombat(random),
    cpu: null,
    stats: { kos: 0, matchTime: 0 },
    winner: null,
    roundWinner: null,
    screenT: 0,
    time: 0,
  };
  return world;
}

function setAnnounce(world, text, sub, dur, color) {
  world.announce = { text, sub: sub || '', dur, t: dur, color: color || '#ffe08a' };
}

function startRound(world) {
  const cx = FIELD.width / 2;
  resetFighterForRound(world.p1, cx - SPAWN_GAP / 2);
  resetFighterForRound(world.p2, cx + SPAWN_GAP / 2);
  world.p1.ghostHp = MAX_HP;
  world.p2.ghostHp = MAX_HP;
  clearCombat(world.combat);
  world.timer = ROUND_TIME;
  world.screen = SCREEN_INTRO;
  world.screenT = 0;
  setAnnounce(world, `RONDE ${world.round}`, `${world.p1.char.name}  vs  ${world.p2.char.name}`, 1.5, '#ffe08a');
  world.audio.play('bell', 0.8);
}

export function startMatch(world) {
  world.stage = STAGES[world.selStage];
  world.p1 = createFighter(CHARACTERS[world.selP1], 1, FIELD.width / 2 - SPAWN_GAP / 2);
  world.p2 = createFighter(CHARACTERS[world.selP2], -1, FIELD.width / 2 + SPAWN_GAP / 2);
  world.p1.ghostHp = MAX_HP;
  world.p2.ghostHp = MAX_HP;
  world.round = 1;
  world.stats = { kos: 0, matchTime: 0 };
  world.winner = null;
  world.roundWinner = null;
  world.cpu = world.mode === 'cpu' ? createCpu(CPU_DIFFICULTY[world.difficulty], world.random) : null;
  startRound(world);
}

function endRound(world, winner, reason) {
  world.roundWinner = winner;
  if (winner) winner.roundsWon += 1;
  world.screen = SCREEN_ROUND_END;
  world.screenT = 0;
  setAnnounce(
    world,
    reason === 'time' ? 'WAKTU HABIS' : 'K.O.!',
    winner ? `${winner.char.name} memenangkan ronde ${world.round}` : 'Ronde seri — diulang',
    1.8,
    reason === 'time' ? '#cfe3ef' : '#ff5a3c',
  );
}

function endMatch(world) {
  world.winner = world.p1.roundsWon > world.p2.roundsWon ? world.p1 : world.p2;
  world.screen = SCREEN_MATCH_END;
  world.screenT = 0;
  world.audio.play('win', 0.9);
}

function nextAfterRound(world) {
  if (world.roundWinner && world.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
    endMatch(world);
    return;
  }
  if (world.roundWinner) world.round += 1;
  startRound(world);
}

function onCombatEvent(world, type, data) {
  if (type === 'hit') {
    world.audio.play(data.dmg >= 9 ? 'kick' : 'punch', 0.9);
  } else if (type === 'block') {
    world.audio.play('block', 0.7);
  } else if (type === 'ko') {
    world.stats.kos += 1;
    world.audio.play('bell', 1);
  }
}

/** One fixed step of the whole match. `input` is the object from createInput(). */
export function stepWorld(world, input) {
  const { global, mouse } = input.read();
  world.time += STEP;
  if (global.mute) {
    const m = world.audio.toggleMute();
    world.muted = m;
  }

  // Announcement countdown.
  if (world.announce) {
    world.announce.t -= STEP;
    if (world.announce.t <= 0) world.announce = null;
  }

  // Ghost HP trails real HP.
  for (const f of [world.p1, world.p2]) {
    if (f.ghostHp === undefined) f.ghostHp = f.hp;
    if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 22 * STEP);
    else f.ghostHp = f.hp;
  }

  switch (world.screen) {
    case SCREEN_TITLE: {
      if (input.wasPressed('KeyW') || input.wasPressed('ArrowUp')) {
        world.titleCursor = (world.titleCursor + 1) % 2;
        world.audio.play('click', 0.6);
      }
      if (input.wasPressed('KeyS') || input.wasPressed('ArrowDown')) {
        world.titleCursor = (world.titleCursor + 1) % 2;
        world.audio.play('click', 0.6);
      }
      if (world.titleCursor === 0) {
        if (input.wasPressed('KeyA') || input.wasPressed('ArrowLeft')) {
          world.difficulty = (world.difficulty + CPU_DIFFICULTY.length - 1) % CPU_DIFFICULTY.length;
          world.audio.play('click', 0.6);
        }
        if (input.wasPressed('KeyD') || input.wasPressed('ArrowRight')) {
          world.difficulty = (world.difficulty + 1) % CPU_DIFFICULTY.length;
          world.audio.play('click', 0.6);
        }
      }
      // Mouse: click a mode button.
      if (mouse.clicked) {
        for (let i = 0; i < 2; i += 1) {
          const y = 440 + i * 62;
          if (mouse.clickX >= 440 && mouse.clickX <= 840 && mouse.clickY >= y - 24 && mouse.clickY <= y + 24) {
            world.titleCursor = i;
            world.mode = i === 0 ? 'cpu' : 'versus';
            toSelect(world);
            input.consume();
            return;
          }
        }
      }
      if (global.confirm) {
        world.mode = world.titleCursor === 0 ? 'cpu' : 'versus';
        toSelect(world);
      }
      break;
    }
    case SCREEN_SELECT: {
      if (global.back) {
        world.screen = SCREEN_TITLE;
        world.screenT = 0;
        world.audio.play('click', 0.6);
        break;
      }
      // P1 cursor.
      if (!world.lockedP1) {
        if (input.wasPressed('KeyA')) { world.selP1 = (world.selP1 + 3) % 4; world.audio.play('click', 0.5); }
        if (input.wasPressed('KeyD')) { world.selP1 = (world.selP1 + 1) % 4; world.audio.play('click', 0.5); }
        if (input.wasPressed('KeyF')) { world.lockedP1 = true; world.audio.play('click', 0.8); }
      }
      // P2 cursor.
      if (!world.lockedP2) {
        if (input.wasPressed('ArrowLeft')) { world.selP2 = (world.selP2 + 3) % 4; world.audio.play('click', 0.5); }
        if (input.wasPressed('ArrowRight')) { world.selP2 = (world.selP2 + 1) % 4; world.audio.play('click', 0.5); }
        if (input.wasPressed('Comma')) { world.lockedP2 = true; world.audio.play('click', 0.8); }
      }
      // Stage: P1 W/S cycles.
      if (input.wasPressed('KeyW')) { world.selStage = (world.selStage + STAGES.length - 1) % STAGES.length; world.stage = STAGES[world.selStage]; world.audio.play('click', 0.5); }
      if (input.wasPressed('KeyS')) { world.selStage = (world.selStage + 1) % STAGES.length; world.stage = STAGES[world.selStage]; world.audio.play('click', 0.5); }
      if (global.confirm) {
        if (!world.lockedP1) world.lockedP1 = true;
        else if (!world.lockedP2) world.lockedP2 = true;
        else startMatch(world);
        world.audio.play('click', 0.8);
      }
      break;
    }
    case SCREEN_INTRO: {
      world.screenT += STEP;
      if (world.screenT >= 1.5) {
        world.screen = SCREEN_FIGHT;
        world.screenT = 0;
        setAnnounce(world, 'BERTARUNG!', '', 0.8, '#ffffff');
        world.audio.play('bell', 0.9);
      }
      break;
    }
    case SCREEN_FIGHT: {
      if (global.pause) {
        world.screen = SCREEN_PAUSED;
        world.screenT = 0;
        break;
      }
      world.stats.matchTime += STEP;
      const p1pad = input.read().p1;
      let p2pad;
      if (world.mode === 'cpu' && world.cpu) {
        p2pad = stepCpu(world.cpu, world.p2, world.p1, STEP);
      } else {
        p2pad = input.read().p2;
      }
      const e1 = stepFighter(world.p1, p1pad, world.p2, STEP);
      const e2 = stepFighter(world.p2, p2pad, world.p1, STEP);
      // Bodies cannot pass through each other: push apart on overlap.
      if (world.p1.state !== FIGHTER_KO && world.p2.state !== FIGHTER_KO) {
        const minGap = (world.p1.char.width + world.p2.char.width) / 2 - 8;
        const gap = world.p2.x - world.p1.x;
        if (Math.abs(gap) < minGap) {
          const push = (minGap - Math.abs(gap)) / 2;
          const dir = gap >= 0 ? 1 : -1;
          world.p1.x = Math.max(40 + world.p1.char.width / 2, world.p1.x - dir * push);
          world.p2.x = Math.min(FIELD.width - 40 - world.p2.char.width / 2, world.p2.x + dir * push);
        }
      }
      if (e1 === 'jump') world.audio.play('jump', 0.5);
      if (e2 === 'jump') world.audio.play('jump', 0.5);
      if (e1 === 'projectile') { spawnProjectile(world.combat, world.p1, world.p2); world.audio.play('wave', 0.8); }
      if (e2 === 'projectile') { spawnProjectile(world.combat, world.p2, world.p1); world.audio.play('wave', 0.8); }
      if (e1 === 'super') {
        spawnSuper(world.combat, world.p1, world.p2);
        setAnnounce(world, world.p1.char.superMove.name.toUpperCase() + '!', world.p1.char.superMove.desc, 1.0, world.p1.char.glow);
        world.audio.play('super', 1);
      }
      if (e2 === 'super') {
        spawnSuper(world.combat, world.p2, world.p1);
        setAnnounce(world, world.p2.char.superMove.name.toUpperCase() + '!', world.p2.char.superMove.desc, 1.0, world.p2.char.glow);
        world.audio.play('super', 1);
      }
      const ko = stepCombat(world.combat, world.p1, world.p2, (t, d) => onCombatEvent(world, t, d));
      if (ko) {
        endRound(world, ko.winner, 'ko');
        break;
      }
      world.timer -= STEP;
      if (world.timer <= 0) {
        world.timer = 0;
        if (world.p1.hp === world.p2.hp) endRound(world, null, 'time');
        else endRound(world, world.p1.hp > world.p2.hp ? world.p1 : world.p2, 'time');
      }
      break;
    }
    case SCREEN_ROUND_END: {
      world.screenT += STEP;
      // Let the KO slow-mo finish, then move on.
      if (world.screenT >= 2.0) nextAfterRound(world);
      break;
    }
    case SCREEN_MATCH_END: {
      if (global.confirm) {
        world.p1.roundsWon = 0;
        world.p2.roundsWon = 0;
        startRound(world);
      } else if (global.back) {
        world.screen = SCREEN_TITLE;
        world.screenT = 0;
      }
      break;
    }
    case SCREEN_PAUSED: {
      if (global.pause) {
        world.screen = SCREEN_FIGHT;
        world.screenT = 0;
      }
      break;
    }
    default:
      break;
  }
  input.consume();
}

function toSelect(world) {
  world.screen = SCREEN_SELECT;
  world.screenT = 0;
  world.selP1 = 0;
  world.selP2 = 1;
  world.selStage = 0;
  world.stage = STAGES[0];
  world.lockedP1 = false;
  world.lockedP2 = false;
  world.audio.play('click', 0.7);
  world.audio.unlock();
}

/** Debug snapshot for the headless playtest harness. */
export function worldState(world) {
  const snap = (f) => ({
    x: Math.round(f.x),
    hp: f.hp,
    meter: Math.round(f.meter),
    roundsWon: f.roundsWon,
    char: f.char.id,
    state: f.state,
  });
  return {
    screen: world.screen,
    mode: world.mode,
    p1: snap(world.p1),
    p2: snap(world.p2),
    cpuP2: world.mode === 'cpu',
    timer: Math.ceil(world.timer),
    round: world.round,
    projectiles: world.combat.projectiles.length,
    selP1: world.selP1,
    selP2: world.selP2,
    selStage: world.selStage,
    lockedP1: world.lockedP1,
    lockedP2: world.lockedP2,
    stats: { kos: world.stats.kos, matchTime: Math.round(world.stats.matchTime) },
  };
}
