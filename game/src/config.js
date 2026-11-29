// Every tuning number, fighter and stage in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const PROJECTILE_COST = 25;
export const PROJECTILE_COOLDOWN = 2.0;
export const BLOCK_CHIP = 1;
export const COMBO_WINDOW = 1.2;

/** Fighters stand this far apart at round start. */
export const SPAWN_GAP = 340;

export const GRAVITY = 2400;
export const FLOOR_FRICTION = 0.82;

// Four fighters. Each has its own body, speed, jump, reach, damage and
// signature moves — no two play the same.
export const CHARACTERS = [
  {
    id: 'kala',
    name: 'KALA',
    epithet: 'Api Senja',
    color: '#ff7a2f',
    dark: '#c24e12',
    glow: '#ffb347',
    height: 132,
    width: 56,
    speed: 340,
    jumpVel: 980,
    doubleJump: false,
    jab: { range: 62, dmg: 5, startup: 0.07, recover: 0.16, hitstop: 0.05, knock: 120 },
    kick: { range: 96, dmg: 8, startup: 0.11, recover: 0.26, hitstop: 0.07, knock: 220 },
    sweep: { range: 126, dmg: 10, startup: 0.16, recover: 0.42, hitstop: 0.10, knock: 380 },
    projectile: { name: 'Bara Senja', dmg: 7, speed: 520, size: 16, color: '#ff8c3a' },
    superMove: { name: 'Jurus Senja', dmg: 20, desc: 'Gelombang api menyapu arena' },
    desc: 'Seimbang. Pukulan stabil, jurus api yang bisa diandalkan.',
    stats: { speed: 3, power: 3, range: 3 },
  },
  {
    id: 'rin',
    name: 'RIN',
    epithet: 'Air Pasang',
    color: '#2fd4c4',
    dark: '#0f8f84',
    glow: '#8ff5e8',
    height: 124,
    width: 48,
    speed: 440,
    jumpVel: 1040,
    doubleJump: false,
    jab: { range: 56, dmg: 4, startup: 0.05, recover: 0.12, hitstop: 0.04, knock: 100 },
    kick: { range: 86, dmg: 6, startup: 0.09, recover: 0.20, hitstop: 0.06, knock: 190 },
    sweep: { range: 116, dmg: 8, startup: 0.13, recover: 0.34, hitstop: 0.08, knock: 330 },
    projectile: { name: 'Ombak Senja', dmg: 5, speed: 680, size: 13, color: '#4fe0d2' },
    superMove: { name: 'Pasang Senja', dmg: 16, desc: 'Tiga gelombang air beruntun' },
    desc: 'Paling cepat. Serang bertubi-tubi, lalu mundur sebelum dibalas.',
    stats: { speed: 5, power: 2, range: 2 },
  },
  {
    id: 'guntur',
    name: 'GUNTUR',
    epithet: 'Petir Malam',
    color: '#b78cff',
    dark: '#6d3fd4',
    glow: '#d9b8ff',
    height: 146,
    width: 72,
    speed: 260,
    jumpVel: 880,
    doubleJump: false,
    jab: { range: 66, dmg: 7, startup: 0.10, recover: 0.22, hitstop: 0.06, knock: 160 },
    kick: { range: 102, dmg: 11, startup: 0.15, recover: 0.32, hitstop: 0.09, knock: 300 },
    sweep: { range: 132, dmg: 13, startup: 0.20, recover: 0.50, hitstop: 0.12, knock: 460 },
    projectile: { name: 'Halilintar', dmg: 9, speed: 420, size: 19, color: '#c9a0ff' },
    superMove: { name: 'Badai Guntur', dmg: 24, desc: 'Sambaran petir dari langit' },
    desc: 'Paling kuat. Lambat, tapi satu pukulan terasa seperti petir.',
    stats: { speed: 2, power: 5, range: 4 },
  },
  {
    id: 'bayu',
    name: 'BAYU',
    epithet: 'Angin Liar',
    color: '#7ddc5a',
    dark: '#3f8f2a',
    glow: '#c2f5a8',
    height: 126,
    width: 50,
    speed: 400,
    jumpVel: 1080,
    doubleJump: true,
    jab: { range: 60, dmg: 4, startup: 0.06, recover: 0.13, hitstop: 0.04, knock: 110 },
    kick: { range: 92, dmg: 7, startup: 0.10, recover: 0.22, hitstop: 0.06, knock: 210 },
    sweep: { range: 122, dmg: 9, startup: 0.14, recover: 0.36, hitstop: 0.09, knock: 350 },
    projectile: { name: 'Pusaran Bayu', dmg: 6, speed: 600, size: 15, color: '#9be87e' },
    superMove: { name: 'Topan Bayu', dmg: 18, desc: 'Pusaran angin mengangkat lawan' },
    desc: 'Paling lincah. Lompat dua kali, serang dari udara.',
    stats: { speed: 4, power: 3, range: 3 },
  },
];

// Three stages: same arena geometry, different sky, ground and decoration.
export const STAGES = [
  {
    id: 'atap',
    name: 'ATAP SENJA',
    sub: 'Atap kota di bawah matahari terbenam',
    skyTop: '#1b1440',
    skyMid: '#5b2a6e',
    skyLow: '#e2603a',
    sun: '#ffb347',
    sunY: 300,
    ground: '#241a33',
    groundTop: '#3a2b52',
    accent: '#ff7a2f',
    decor: 'skyline',
  },
  {
    id: 'pantai',
    name: 'PANTAI SENJA',
    sub: 'Pasir basah, ombak, dan langit jingga',
    skyTop: '#0e2a4d',
    skyMid: '#2a5d8f',
    skyLow: '#ff9a5c',
    sun: '#ffd27d',
    sunY: 330,
    ground: '#8a6a45',
    groundTop: '#c9a06a',
    accent: '#2fd4c4',
    decor: 'sea',
  },
  {
    id: 'candi',
    name: 'CANDI SENJA',
    sub: 'Reruntuhan batu tua di bawah langit ungu',
    skyTop: '#160f33',
    skyMid: '#4d2a6e',
    skyLow: '#c94f6d',
    sun: '#ff9e7d',
    sunY: 280,
    ground: '#2e2a26',
    groundTop: '#57503f',
    accent: '#b78cff',
    decor: 'temple',
  },
];

export const CPU_DIFFICULTY = [
  { id: 'santai', name: 'SANTAI', aggression: 0.35, reaction: 0.45, blockChance: 0.15, mistake: 0.30 },
  { id: 'normal', name: 'NORMAL', aggression: 0.60, reaction: 0.25, blockChance: 0.30, mistake: 0.15 },
  { id: 'ganas', name: 'GANAS', aggression: 0.85, reaction: 0.12, blockChance: 0.45, mistake: 0.05 },
];

export const BEST_KEY = 'arena-senja-best';
