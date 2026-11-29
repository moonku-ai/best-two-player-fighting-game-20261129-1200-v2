// Staged screenshot scenes: real game states, painted through the real
// renderer, fixed by seed so the same shot reproduces the same pixels.
import { FIELD, CHARACTERS, STAGES, MAX_HP } from './config.js';
import { createFighter, FIGHTER_ATTACK, FIGHTER_KO, FIGHTER_WIN } from './fighter.js';
import { burst, addNumber } from './combat.js';
import { SCREEN_FIGHT, SCREEN_MATCH_END } from './world.js';

function baseFight(world, p1Char, p2Char, stageIdx) {
  world.stage = STAGES[stageIdx];
  world.selStage = stageIdx;
  world.p1 = createFighter(CHARACTERS[p1Char], 1, FIELD.width / 2 - 170);
  world.p2 = createFighter(CHARACTERS[p2Char], -1, FIELD.width / 2 + 170);
  world.p1.ghostHp = world.p1.hp;
  world.p2.ghostHp = world.p2.hp;
  world.combat.projectiles.length = 0;
  world.combat.particles.length = 0;
  world.combat.numbers.length = 0;
  world.screen = SCREEN_FIGHT;
  world.announce = null;
}

export function stageShot(name, world) {
  const c = world.combat;
  if (name === '1-cover') {
    // Mid-clash: KALA kicks, GUNTUR blocks low, sparks flying, HP dented.
    baseFight(world, 0, 2, 0);
    world.p1.hp = 78; world.p2.hp = 84;
    world.p1.ghostHp = 84; world.p2.ghostHp = 90;
    world.p1.meter = 62; world.p2.meter = 45;
    world.p1.roundsWon = 1; world.p2.roundsWon = 0;
    world.round = 2;
    world.timer = 41;
    world.p1.x = FIELD.width / 2 - 60;
    world.p2.x = FIELD.width / 2 + 60;
    world.p1.state = FIGHTER_ATTACK;
    world.p1.attackKind = 'kick';
    world.p1.stateT = 0.12;
    world.p2.state = 'block';
    world.p2.blocking = true;
    world.p1.combo = 3;
    world.p1.comboT = 1.0;
    burst(c, FIELD.width / 2 + 30, FIELD.groundY - 90, '#ffb347', 18, 320);
    burst(c, FIELD.width / 2 - 10, FIELD.groundY - 60, '#ff5a3c', 10, 240);
    addNumber(c, FIELD.width / 2 + 30, FIELD.groundY - 130, '8', '#ffe08a', true);
    return { screen: SCREEN_FIGHT };
  }
  if (name === '2-play') {
    // RIN fires Ombak Senja while BAYU jumps over it; combo running.
    baseFight(world, 1, 3, 1);
    world.p1.hp = 91; world.p2.hp = 66;
    world.p1.ghostHp = 91; world.p2.ghostHp = 72;
    world.p1.meter = 30; world.p2.meter = 78;
    world.round = 1;
    world.timer = 52;
    world.p1.x = 420;
    world.p2.x = 820;
    world.p2.y = FIELD.groundY - 150;
    world.p2.onGround = false;
    world.p2.state = 'jump';
    world.p1.state = FIGHTER_ATTACK;
    world.p1.attackKind = 'kick';
    world.p1.stateT = 0.1;
    world.p1.combo = 5;
    world.p1.comboT = 1.1;
    c.projectiles.push({
      x: 560, y: FIELD.groundY - 90, vx: 680, dmg: 5, size: 13,
      color: '#4fe0d2', owner: world.p1, foe: world.p2, life: 2.2,
    });
    burst(c, 560, FIELD.groundY - 90, '#4fe0d2', 8, 200);
    addNumber(c, 820, FIELD.groundY - 220, '6', '#ffe08a');
    return { screen: SCREEN_FIGHT };
  }
  if (name === '3-super') {
    // GUNTUR unleashes Badai Guntur at low HP; KALA cornered.
    baseFight(world, 2, 0, 2);
    world.p1.hp = 22; world.p2.hp = 31;
    world.p1.ghostHp = 26; world.p2.ghostHp = 38;
    world.p1.meter = 0; world.p2.meter = 40;
    world.p1.roundsWon = 1; world.p2.roundsWon = 1;
    world.round = 3;
    world.timer = 18;
    world.p1.x = 380;
    world.p2.x = 900;
    world.p1.state = FIGHTER_ATTACK;
    world.p1.attackKind = 'jab';
    world.p1.stateT = 0.08;
    world.p2.state = 'block';
    world.p2.blocking = true;
    c.projectiles.push({
      x: 520, y: FIELD.groundY - 100, vx: 900, dmg: 24, size: 34,
      color: '#d9b8ff', owner: world.p1, foe: world.p2, life: 1.6, isSuper: true,
    });
    burst(c, 460, FIELD.groundY - 100, '#d9b8ff', 30, 420);
    burst(c, 900, FIELD.groundY - 80, '#b78cff', 14, 300);
    world.announce = { text: 'BADAI GUNTUR!', sub: 'Sambaran petir dari langit', dur: 1.2, t: 1.0, color: '#d9b8ff' };
    return { screen: SCREEN_FIGHT };
  }
  // 4-end: match over, GUNTUR wins 2-0, stats on screen.
  baseFight(world, 2, 0, 0);
  world.p1.hp = 64; world.p2.hp = 0;
  world.p1.ghostHp = 64; world.p2.ghostHp = 0;
  world.p1.meter = 55; world.p2.meter = 20;
  world.p1.roundsWon = 2; world.p2.roundsWon = 0;
  world.round = 2;
  world.timer = 33;
  world.p1.x = FIELD.width / 2 - 120;
  world.p2.x = FIELD.width / 2 + 140;
  world.p1.state = FIGHTER_WIN;
  world.p2.state = FIGHTER_KO;
  world.p1.hitsLanded = 23;
  world.p2.hitsLanded = 14;
  world.p1.damageDealt = 164;
  world.p2.damageDealt = 98;
  world.p1.maxCombo = 7;
  world.p2.maxCombo = 4;
  world.stats.kos = 2;
  world.stats.matchTime = 87;
  world.winner = world.p1;
  world.screen = SCREEN_MATCH_END;
  burst(c, world.p1.x, FIELD.groundY - 120, '#d9b8ff', 24, 300);
  return { screen: SCREEN_MATCH_END };
}
