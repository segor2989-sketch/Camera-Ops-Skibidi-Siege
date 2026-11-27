export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'shop'
  | 'gameover'
  | 'victory';

export type DifficultyId = 'recruit' | 'agent' | 'titan';

export type ChassisId = 'standard' | 'plunger' | 'titan';

export type WeaponId = 'pulse' | 'shotgun' | 'railgun' | 'plasma';

export type AllyType = 'speakerman' | 'tvman';

export type EnemyType =
  | 'grunt'
  | 'jetpack'
  | 'strider'
  | 'tank'
  | 'boss';

export type CameraMode = 'tactical' | 'chase';

export type LanguageId = 'en' | 'ru';

export interface ChassisConfig {
  id: ChassisId;
  name: string;
  role: string;
  description: string;
  baseHp: number;
  baseSpeed: number;
  damageMult: number;
  dashCooldown: number;
  unlockCost: number;
  accentHex: string;
}

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  hotkey: string;
  description: string;
  damage: number;
  fireRate: number; // shots per second
  projectileSpeed: number;
  range: number;
  spread: number;
  pellets: number;
  pierce: number;
  splashRadius: number;
  unlockCost: number;
  color: string;
}

export interface RunUpgradeLevels {
  damage: number;
  fireRate: number;
  maxHp: number;
  moveSpeed: number;
  critChance: number;
  magnet: number;
}

export interface MetaUpgradeLevels {
  hullPlating: number;
  opticalCore: number;
  servoBoost: number;
  scrapBonus: number;
}

export interface SaveData {
  credits: number;
  highScore: number;
  bestWave: number;
  totalFlushed: number;
  unlockedChassis: ChassisId[];
  unlockedWeapons: WeaponId[];
  selectedChassis: ChassisId;
  metaUpgrades: MetaUpgradeLevels;
  muted: boolean;
  volume: number;
  autoFire: boolean;
  cameraMode: CameraMode;
  language: LanguageId;
}

export interface FloatingTextEvent {
  id: number;
  text: string;
  x: number; // screen px
  y: number; // screen px
  color: string;
  crit?: boolean;
  createdAt: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  scrap: number;
  score: number;
  combo: number;
  comboTimer: number;
  wave: number;
  maxWaves: number;
  enemiesRemaining: number;
  waveState: 'combat' | 'intermission';
  intermissionTimer: number;
  activeWeapon: WeaponId;
  unlockedRunWeapons: WeaponId[];
  dashCooldown: number;
  dashMaxCooldown: number;
  flashCooldown: number;
  flashMaxCooldown: number;
  overdriveCooldown: number;
  overdriveMaxCooldown: number;
  overdriveActive: number;
  allyCount: number;
  allyMaxCount: number;
  allyCooldown: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  flushedCount: number;
  maxCombo: number;
  creditsEarned: number;
  upgradeLevels: RunUpgradeLevels;
  waveBannerText: string | null;
}

export const CHASSIS_CATALOG: Record<ChassisId, ChassisConfig> = {
  standard: {
    id: 'standard',
    name: 'Agent Cameraman',
    role: 'Balanced Vanguard',
    description: 'Standard-issue Alliance operative with balanced armor, rapid optics, and reliable thrusters.',
    baseHp: 120,
    baseSpeed: 10.5,
    damageMult: 1.0,
    dashCooldown: 2.0,
    unlockCost: 0,
    accentHex: '#38bdf8',
  },
  plunger: {
    id: 'plunger',
    name: 'Plunger Operative',
    role: 'High-Speed Striker',
    description: 'Agile trench-coat specialist with twin plunger shockwaves, faster dash cooldown, and +15% weapon output.',
    baseHp: 105,
    baseSpeed: 12.8,
    damageMult: 1.15,
    dashCooldown: 1.35,
    unlockCost: 250,
    accentHex: '#a855f7',
  },
  titan: {
    id: 'titan',
    name: 'Titan Cameraman',
    role: 'Heavy Siege Chassis',
    description: 'Reinforced heavy frame powered by a glowing Core Reactor. Massive durability and +35% firepower.',
    baseHp: 210,
    baseSpeed: 9.2,
    damageMult: 1.35,
    dashCooldown: 2.4,
    unlockCost: 600,
    accentHex: '#f59e0b',
  },
};

export const WEAPON_CATALOG: Record<WeaponId, WeaponConfig> = {
  pulse: {
    id: 'pulse',
    name: 'Optical Pulse Rifle',
    hotkey: '1',
    description: 'High-velocity cyan energy bolts with crisp accuracy and steady cooling.',
    damage: 24,
    fireRate: 6.2,
    projectileSpeed: 42,
    range: 38,
    spread: 0.03,
    pellets: 1,
    pierce: 0,
    splashRadius: 0,
    unlockCost: 0,
    color: '#38bdf8',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Plunger Scattergun',
    hotkey: '2',
    description: 'Fires a spread of 6 kinetic plungers that shred close-range toilet swarms with heavy knockback.',
    damage: 14,
    fireRate: 1.9,
    projectileSpeed: 34,
    range: 18,
    spread: 0.24,
    pellets: 6,
    pierce: 0,
    splashRadius: 0,
    unlockCost: 80,
    color: '#c084fc',
  },
  railgun: {
    id: 'railgun',
    name: 'Lens Piercer Railgun',
    hotkey: '3',
    description: 'Hyper-focused optical beam that punches straight through up to 4 lined-up Skibidi Toilets.',
    damage: 78,
    fireRate: 1.45,
    projectileSpeed: 68,
    range: 48,
    spread: 0.005,
    pellets: 1,
    pierce: 4,
    splashRadius: 0,
    unlockCost: 140,
    color: '#22d3ee',
  },
  plasma: {
    id: 'plasma',
    name: 'Core Plasma Cannon',
    hotkey: '4',
    description: 'Launches unstable reactor spheres that detonate in a wide porcelain-shattering blast.',
    damage: 64,
    fireRate: 1.6,
    projectileSpeed: 28,
    range: 34,
    spread: 0.04,
    pellets: 1,
    pierce: 0,
    splashRadius: 4.5,
    unlockCost: 200,
    color: '#fb923c',
  },
};

export const DIFFICULTY_CONFIG: Record<
  DifficultyId,
  { label: string; hpMult: number; speedMult: number; spawnMult: number; rewardMult: number; description: string }
> = {
  recruit: {
    label: 'Recruit',
    hpMult: 0.85,
    speedMult: 0.9,
    spawnMult: 0.85,
    rewardMult: 0.9,
    description: 'Forgiving wave pressure ideal for mastering movement and upgrades.',
  },
  agent: {
    label: 'Agent',
    hpMult: 1.0,
    speedMult: 1.0,
    spawnMult: 1.0,
    rewardMult: 1.0,
    description: 'Standard tactical intensity with balanced boss encounters.',
  },
  titan: {
    label: 'Titan',
    hpMult: 1.35,
    speedMult: 1.12,
    spawnMult: 1.25,
    rewardMult: 1.4,
    description: 'Relentless toilet hordes, faster bosses, and +40% Alliance Credits.',
  },
};
