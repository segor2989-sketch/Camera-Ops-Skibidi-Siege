import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENA_HALF_SIZE, ArenaObstacle, buildMetroPlaza } from './arena';
import { soundEngine } from './audio';
import {
  AllyRig,
  CameramanRig,
  createAllyModel,
  createCameramanModel,
  createPickupModel,
  createSkibidiModel,
  PickupKind,
  SkibidiRig,
} from './models';
import { TRANSLATIONS } from './i18n';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  AllyType,
  CameraMode,
  CHASSIS_CATALOG,
  ChassisId,
  DIFFICULTY_CONFIG,
  DifficultyId,
  EnemyType,
  FloatingTextEvent,
  GamePhase,
  HudSnapshot,
  RunUpgradeLevels,
  SaveData,
  WEAPON_CATALOG,
  WeaponId,
} from './types';

// Reusable math objects (Zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _aimTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _mouseNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
const _projVec = new THREE.Vector3();

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  fromEnemy: boolean;
  pierceLeft: number;
  splashRadius: number;
  hitIds: Set<number>;
  color: number;
}

interface EnemyEntity {
  id: number;
  type: EnemyType;
  rig: SkibidiRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  windupTimer: number;
  windupDuration: number;
  windupTargetX: number;
  windupTargetZ: number;
  telegraphMesh?: THREE.Mesh;
  hitFlashTimer: number;
  stunTimer: number;
  slowTimer: number;
  bobPhase: number;
  squash: number;
  scrapValue: number;
  scoreValue: number;
}

interface AllyEntity {
  type: AllyType;
  rig: AllyRig;
  x: number;
  z: number;
  life: number;
  fireCooldown: number;
  pulsePhase: number;
}

interface PickupEntity {
  kind: PickupKind;
  mesh: THREE.Group;
  x: number;
  z: number;
  life: number;
  bobPhase: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  spin: number;
  scaleRate: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface HazardZone {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFloatingText: (evt: FloatingTextEvent) => void;
  onRunComplete: (result: {
    victory: boolean;
    score: number;
    wave: number;
    flushed: number;
    maxCombo: number;
    creditsEarned: number;
  }) => void;
}

const MAX_WAVES = 10;

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private obstacles: ArenaObstacle[] = [];
  private monumentRing!: THREE.Mesh;
  private arenaDispose: () => void = () => {};

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private hudSyncTimer = 0;
  private floatingTextSeq = 1;

  // Game State
  private phase: GamePhase = 'title';
  private difficulty: DifficultyId = 'agent';
  private cameraMode: CameraMode = 'tactical';
  private autoFire = false;
  private saveData: SaveData;

  // Player State
  private playerRig!: CameramanRig;
  private playerChassis: ChassisId = 'standard';
  private playerX = 0;
  private playerZ = 6;
  private playerYaw = 0;
  private playerHp = 120;
  private playerMaxHp = 120;
  private playerEnergy = 100;
  private playerMaxEnergy = 100;
  private playerScrap = 0;
  private playerScore = 0;
  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private flushedCount = 0;
  private creditsEarned = 0;
  private walkCycle = 0;
  private invulnTimer = 0;

  // Weapons & Abilities
  private activeWeapon: WeaponId = 'pulse';
  private unlockedRunWeapons: WeaponId[] = ['pulse'];
  private fireCooldown = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = 0;
  private flashCooldown = 0;
  private overdriveCooldown = 0;
  private overdriveActive = 0;
  private allyCooldown = 0;

  // Run Upgrades
  private upgradeLevels: RunUpgradeLevels = {
    damage: 0,
    fireRate: 0,
    maxHp: 0,
    moveSpeed: 0,
    critChance: 0,
    magnet: 0,
  };

  // Wave Director
  private wave = 1;
  private waveState: 'combat' | 'intermission' = 'combat';
  private intermissionTimer = 0;
  private waveToSpawn: EnemyType[] = [];
  private spawnTimer = 0;
  private waveBannerText: string | null = null;
  private waveBannerTimer = 0;

  // Entities
  private nextEnemyId = 1;
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private allies: AllyEntity[] = [];
  private pickups: PickupEntity[] = [];
  private particles: Particle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private hazards: HazardZone[] = [];

  // Demo background actors for Title Screen
  private demoEnemies: SkibidiRig[] = [];
  private titleOrbitAngle = 0;

  // Camera & Juice
  private camPos = new THREE.Vector3(0, 18, 22);
  private camLook = new THREE.Vector3(0, 1, 0);
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private aimWorldX = 0;
  private aimWorldZ = 0;
  private aimReticleMesh!: THREE.Mesh;

  // Input State (held vs edge-triggered)
  private heldKeys = new Set<string>();
  private mouseDown = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private hasPointer = false;

  // Shared Projectile / Particle Geometries
  private sharedGeos: {
    sphere: THREE.SphereGeometry;
    bolt: THREE.BoxGeometry;
    shard: THREE.BoxGeometry;
    ring: THREE.RingGeometry;
    plunger: THREE.CylinderGeometry;
  };

  constructor(container: HTMLElement, initialSave: SaveData, callbacks: EngineCallbacks) {
    this.container = container;
    this.saveData = initialSave;
    this.callbacks = callbacks;
    this.cameraMode = initialSave.cameraMode;
    this.autoFire = initialSave.autoFire;
    this.playerChassis = initialSave.selectedChassis;

    // 1. Software WebGL detection
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 2. Renderer Setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera
    this.scene = new THREE.Scene();
    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.1, 220);
    this.camera.position.copy(this.camPos);

    // 4. Mandatory Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 5. Procedural Textures & Arena
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    const arena = buildMetroPlaza(this.scene, this.textures, this.isSoftwareGl);
    this.obstacles = arena.obstacles;
    this.monumentRing = arena.monumentRing;
    this.arenaDispose = arena.dispose;

    // 6. Shared Geometries
    this.sharedGeos = {
      sphere: new THREE.SphereGeometry(0.2, 10, 10),
      bolt: new THREE.BoxGeometry(0.14, 0.14, 0.72),
      shard: new THREE.BoxGeometry(0.18, 0.18, 0.18),
      ring: new THREE.RingGeometry(0.82, 1.0, 28),
      plunger: new THREE.CylinderGeometry(0.08, 0.14, 0.45, 8),
    };

    // 7. Aim Reticle on ground
    this.aimReticleMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.aimReticleMesh.rotation.x = -Math.PI / 2;
    this.aimReticleMesh.position.y = 0.04;
    this.aimReticleMesh.visible = false;
    this.scene.add(this.aimReticleMesh);

    // 8. Build Player & Title Demo Actors
    this.rebuildPlayerModel(this.playerChassis);
    this.spawnTitleDemoToilets();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private rebuildPlayerModel(chassis: ChassisId) {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerChassis = chassis;
    this.playerRig = createCameramanModel(chassis, this.textures, this.isSoftwareGl);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.playerRig.root);
  }

  private spawnTitleDemoToilets() {
    this.clearTitleDemoToilets();
    const types: EnemyType[] = ['grunt', 'jetpack', 'strider', 'tank'];
    types.forEach((t, i) => {
      const rig = createSkibidiModel(t, this.textures, this.isSoftwareGl);
      const ang = (i / types.length) * Math.PI * 2;
      rig.root.position.set(Math.cos(ang) * 14, 0, Math.sin(ang) * 14);
      this.scene.add(rig.root);
      this.demoEnemies.push(rig);
    });
  }

  private clearTitleDemoToilets() {
    this.demoEnemies.forEach((r) => this.scene.remove(r.root));
    this.demoEnemies = [];
  }

  // ==================== PUBLIC API ====================

  public updateSaveData(save: SaveData) {
    this.saveData = save;
    this.cameraMode = save.cameraMode;
    this.autoFire = save.autoFire;
    if (this.phase === 'title' && save.selectedChassis !== this.playerChassis) {
      this.rebuildPlayerModel(save.selectedChassis);
    }
  }

  public startNewRun(difficulty: DifficultyId, save: SaveData) {
    this.saveData = save;
    this.difficulty = difficulty;
    this.cameraMode = save.cameraMode;
    this.autoFire = save.autoFire;
    this.clearTitleDemoToilets();
    this.clearCombatEntities();

    this.rebuildPlayerModel(save.selectedChassis);
    const chassisCfg = CHASSIS_CATALOG[save.selectedChassis];

    this.upgradeLevels = {
      damage: 0,
      fireRate: 0,
      maxHp: 0,
      moveSpeed: 0,
      critChance: 0,
      magnet: 0,
    };

    const metaHpBonus = save.metaUpgrades.hullPlating * 20;
    this.playerMaxHp = chassisCfg.baseHp + metaHpBonus;
    this.playerHp = this.playerMaxHp;
    this.playerMaxEnergy = 100;
    this.playerEnergy = 100;
    this.playerScrap = 40;
    this.playerScore = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.flushedCount = 0;
    this.creditsEarned = 0;

    this.playerX = 0;
    this.playerZ = 7.5;
    this.playerYaw = Math.PI;
    this.invulnTimer = 1.0;

    this.unlockedRunWeapons = [...save.unlockedWeapons];
    this.activeWeapon = this.unlockedRunWeapons[0] ?? 'pulse';
    this.fireCooldown = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.flashCooldown = 0;
    this.overdriveCooldown = 0;
    this.overdriveActive = 0;
    this.allyCooldown = 0;

    this.phase = 'playing';
    this.aimReticleMesh.visible = true;
    this.startWave(1);
    this.emitHud();
  }

  public returnToTitle() {
    this.clearCombatEntities();
    this.phase = 'title';
    this.aimReticleMesh.visible = false;
    this.playerX = 0;
    this.playerZ = 5.5;
    this.playerYaw = 0;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = 0;
    this.spawnTitleDemoToilets();
    this.emitHud();
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.heldKeys.clear();
      this.mouseDown = false;
      this.emitHud();
    }
  }

  public resumeGame() {
    if (this.phase === 'paused' || this.phase === 'shop') {
      this.phase = 'playing';
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public openShop() {
    if (this.phase === 'playing') {
      this.phase = 'shop';
      this.heldKeys.clear();
      this.mouseDown = false;
      this.emitHud();
    }
  }

  public startNextWaveFromShop() {
    if (this.phase === 'shop') {
      this.phase = 'playing';
      this.waveState = 'combat';
      this.startWave(this.wave + 1);
      this.emitHud();
    }
  }

  public selectWeapon(weapon: WeaponId) {
    if (!this.unlockedRunWeapons.includes(weapon)) return;
    this.activeWeapon = weapon;
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
  }

  public setAutoFire(enabled: boolean) {
    this.autoFire = enabled;
  }

  public buyRunUpgrade(kind: keyof RunUpgradeLevels, cost: number): boolean {
    if (this.playerScrap < cost) return false;
    this.playerScrap -= cost;
    this.upgradeLevels[kind] += 1;
    if (kind === 'maxHp') {
      this.playerMaxHp += 25;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 35);
    }
    soundEngine.playUpgrade();
    this.emitHud();
    return true;
  }

  public unlockRunWeapon(weapon: WeaponId, cost: number): boolean {
    if (this.unlockedRunWeapons.includes(weapon)) return true;
    if (this.playerScrap < cost) return false;
    this.playerScrap -= cost;
    this.unlockedRunWeapons.push(weapon);
    this.activeWeapon = weapon;
    soundEngine.playUpgrade();
    this.emitHud();
    return true;
  }

  public healInShop(cost: number): boolean {
    if (this.playerScrap < cost || this.playerHp >= this.playerMaxHp) return false;
    this.playerScrap -= cost;
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + Math.round(this.playerMaxHp * 0.45));
    soundEngine.playPickup();
    this.emitHud();
    return true;
  }

  public triggerFlashbang() {
    if (this.phase !== 'playing' || this.flashCooldown > 0 || this.playerEnergy < 30) return;
    this.playerEnergy -= 30;
    this.flashCooldown = 8.0;
    soundEngine.playFlashbang();
    this.spawnShockwave(this.playerX, 0.2, this.playerZ, 11, 0xe0f2fe);
    this.addShake(0.45);

    const dmg = 45 * this.getDamageMultiplier();
    this.enemies.forEach((e) => {
      const dist = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (dist <= 11.5) {
        e.stunTimer = Math.max(e.stunTimer, e.type === 'boss' ? 1.5 : 3.2);
        this.damageEnemy(e, dmg, false);
      }
    });
    this.emitHud();
  }

  public triggerOverdrive() {
    if (this.phase !== 'playing' || this.overdriveCooldown > 0 || this.playerEnergy < 40) return;
    this.playerEnergy -= 40;
    this.overdriveCooldown = 14.0;
    this.overdriveActive = 6.0;
    soundEngine.playOverdrive();
    this.spawnShockwave(this.playerX, 0.2, this.playerZ, 6, 0xf59e0b);
    this.emitHud();
  }

  public triggerDeployAlly(type: AllyType = 'speakerman') {
    if (this.phase !== 'playing' || this.allyCooldown > 0) return;
    if (this.allies.length >= 3) return;
    const scrapCost = type === 'speakerman' ? 35 : 45;
    if (this.playerScrap < scrapCost) return;

    this.playerScrap -= scrapCost;
    this.allyCooldown = 4.0;
    const ax = this.playerX + Math.sin(this.playerYaw) * 2.2;
    const az = this.playerZ + Math.cos(this.playerYaw) * 2.2;
    const clamped = this.resolveArenaAndObstacles(ax, az, 0.7);
    const rig = createAllyModel(type, this.textures, this.isSoftwareGl);
    rig.root.position.set(clamped.x, 0, clamped.z);
    this.scene.add(rig.root);

    this.allies.push({
      type,
      rig,
      x: clamped.x,
      z: clamped.z,
      life: 28,
      fireCooldown: 0.4,
      pulsePhase: 0,
    });

    soundEngine.playUpgrade();
    this.spawnShockwave(clamped.x, 0.2, clamped.z, 3.5, type === 'speakerman' ? 0xf43f5e : 0xa855f7);
    this.emitHud();
  }

  // ==================== WAVE DIRECTOR ====================

  private startWave(waveNum: number) {
    this.wave = waveNum;
    this.waveState = 'combat';
    this.waveToSpawn = [];

    const diff = DIFFICULTY_CONFIG[this.difficulty];
    const baseCount = Math.round((7 + waveNum * 3.5) * diff.spawnMult);

    for (let i = 0; i < baseCount; i++) {
      const r = Math.random();
      if (waveNum >= 4 && r < 0.16) {
        this.waveToSpawn.push('tank');
      } else if (waveNum >= 3 && r < 0.36) {
        this.waveToSpawn.push('strider');
      } else if (waveNum >= 2 && r < 0.62) {
        this.waveToSpawn.push('jetpack');
      } else {
        this.waveToSpawn.push('grunt');
      }
    }

    const tr = TRANSLATIONS[this.saveData.language];
    const isBossWave = waveNum === 3 || waveNum === 6 || waveNum === MAX_WAVES;
    if (isBossWave) {
      this.waveToSpawn.push('boss');
      this.waveBannerText = tr.waveBannerBoss(waveNum, waveNum === MAX_WAVES);
    } else {
      this.waveBannerText = tr.waveBannerNormal(waveNum, MAX_WAVES);
    }
    this.waveBannerTimer = 2.8;
    this.spawnTimer = 0.6;
    soundEngine.playWaveBanner(isBossWave);
  }

  private spawnEnemy(type: EnemyType) {
    const diff = DIFFICULTY_CONFIG[this.difficulty];
    const waveScale = 1 + (this.wave - 1) * 0.16;

    // Spawn around outer perimeter away from player
    let sx = 0;
    let sz = 0;
    for (let attempt = 0; attempt < 8; attempt++) {
      const edge = Math.floor(Math.random() * 4);
      const offset = (Math.random() * 2 - 1) * (ARENA_HALF_SIZE - 3);
      if (edge === 0) {
        sx = offset;
        sz = -ARENA_HALF_SIZE + 1.5;
      } else if (edge === 1) {
        sx = offset;
        sz = ARENA_HALF_SIZE - 1.5;
      } else if (edge === 2) {
        sx = -ARENA_HALF_SIZE + 1.5;
        sz = offset;
      } else {
        sx = ARENA_HALF_SIZE - 1.5;
        sz = offset;
      }
      if (Math.hypot(sx - this.playerX, sz - this.playerZ) > 12) break;
    }

    const rig = createSkibidiModel(type, this.textures, this.isSoftwareGl);
    rig.root.position.set(sx, 0, sz);
    this.scene.add(rig.root);

    const stats: Record<
      EnemyType,
      { hp: number; speed: number; dmg: number; radius: number; scrap: number; score: number }
    > = {
      grunt: { hp: 52, speed: 6.2, dmg: 12, radius: 0.78, scrap: 8, score: 100 },
      jetpack: { hp: 64, speed: 8.8, dmg: 16, radius: 0.85, scrap: 12, score: 160 },
      strider: { hp: 85, speed: 5.4, dmg: 14, radius: 0.95, scrap: 16, score: 220 },
      tank: { hp: 190, speed: 3.8, dmg: 26, radius: 1.25, scrap: 26, score: 340 },
      boss: { hp: 1150, speed: 4.1, dmg: 34, radius: 2.2, scrap: 120, score: 2000 },
    };

    const st = stats[type];
    const maxHp = Math.round(st.hp * waveScale * diff.hpMult);

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      rig,
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      radius: st.radius,
      hp: maxHp,
      maxHp,
      speed: st.speed * diff.speedMult,
      damage: Math.round(st.dmg * (1 + (this.wave - 1) * 0.08)),
      attackCooldown: 1.4 + Math.random(),
      windupTimer: 0,
      windupDuration: 0,
      windupTargetX: 0,
      windupTargetZ: 0,
      hitFlashTimer: 0,
      stunTimer: 0,
      slowTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      squash: 1,
      scrapValue: st.scrap,
      scoreValue: st.score,
    });
  }

  // ==================== LOOP & INPUT ====================

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
    this.mouseDown = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    soundEngine.unlock();
    const code = e.code;

    // Edge-triggered actions
    if (!e.repeat) {
      if (code === 'Escape') {
        if (this.phase === 'playing') this.pauseGame();
        else if (this.phase === 'paused') this.resumeGame();
        return;
      }

      if (this.phase === 'playing') {
        if (code === 'Space' || code === 'ShiftLeft') {
          e.preventDefault();
          this.tryDash();
        } else if (code === 'KeyQ') {
          this.triggerFlashbang();
        } else if (code === 'KeyE') {
          this.triggerOverdrive();
        } else if (code === 'KeyR') {
          this.triggerDeployAlly('speakerman');
        } else if (code === 'KeyT') {
          this.triggerDeployAlly('tvman');
        } else if (code === 'KeyB') {
          if (this.waveState === 'intermission') this.openShop();
        } else if (code === 'Digit1') {
          this.selectWeapon('pulse');
        } else if (code === 'Digit2') {
          this.selectWeapon('shotgun');
        } else if (code === 'Digit3') {
          this.selectWeapon('railgun');
        } else if (code === 'Digit4') {
          this.selectWeapon('plasma');
        } else if (code === 'KeyC') {
          this.cameraMode = this.cameraMode === 'tactical' ? 'chase' : 'tactical';
        }
      }
    }

    this.heldKeys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onPointerMove = (e: PointerEvent) => {
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.hasPointer = true;
  };

  private onPointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    if (e.button === 0) {
      this.mouseDown = true;
      this.pointerClientX = e.clientX;
      this.pointerClientY = e.clientY;
      this.hasPointer = true;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button === 0) {
      this.mouseDown = false;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || this.unlockedRunWeapons.length <= 1) return;
    const idx = this.unlockedRunWeapons.indexOf(this.activeWeapon);
    const nextIdx = (idx + (e.deltaY > 0 ? 1 : -1) + this.unlockedRunWeapons.length) % this.unlockedRunWeapons.length;
    this.selectWeapon(this.unlockedRunWeapons[nextIdx]);
  };

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  // ==================== SIMULATION UPDATE ====================

  private update(dt: number) {
    // Rotate central monument ring subtly
    this.monumentRing.rotation.y += dt * 0.85;
    this.monumentRing.rotation.x = Math.sin(this.clock.elapsedTime * 0.9) * 0.35;

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Hitstop freeze for heavy kinetic impact feel
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt);
      return;
    }

    this.updatePlayer(dt);
    this.updateAim();
    this.updateWaveDirector(dt);
    this.updateAllies(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    this.updateParticlesAndRings(dt);
    this.updateCamera(dt);

    // Throttled React HUD updates (~15Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateTitleScene(dt: number) {
    this.titleOrbitAngle += dt * 0.22;
    const rad = 18;
    const targetCamX = Math.sin(this.titleOrbitAngle) * rad;
    const targetCamZ = Math.cos(this.titleOrbitAngle) * rad + 2;
    this.camera.position.set(targetCamX, 8.2, targetCamZ);
    this.camera.lookAt(0, 1.8, 2);

    // Idle hero breathing
    const t = this.clock.elapsedTime;
    this.playerRig.head.rotation.y = Math.sin(t * 0.9) * 0.28;
    this.playerRig.body.position.y = Math.sin(t * 2.2) * 0.03;

    // Patrolling demo toilets
    this.demoEnemies.forEach((rig, i) => {
      const ang = t * 0.45 + (i / this.demoEnemies.length) * Math.PI * 2;
      const rx = Math.cos(ang) * 13.5;
      const rz = Math.sin(ang) * 13.5;
      rig.root.position.set(rx, 0, rz);
      rig.root.rotation.y = -ang;
      rig.headGroup.position.y = 0.92 + Math.sin(t * 6 + i) * 0.08;
    });
  }

  private getMoveSpeed(): number {
    const chassis = CHASSIS_CATALOG[this.playerChassis];
    const metaMult = 1 + this.saveData.metaUpgrades.servoBoost * 0.06;
    const runMult = 1 + this.upgradeLevels.moveSpeed * 0.08;
    const overdriveMult = this.overdriveActive > 0 ? 1.28 : 1.0;
    return chassis.baseSpeed * metaMult * runMult * overdriveMult;
  }

  private getDamageMultiplier(): number {
    const chassis = CHASSIS_CATALOG[this.playerChassis];
    const metaMult = 1 + this.saveData.metaUpgrades.opticalCore * 0.08;
    const runMult = 1 + this.upgradeLevels.damage * 0.16;
    const overdriveMult = this.overdriveActive > 0 ? 1.35 : 1.0;
    return chassis.damageMult * metaMult * runMult * overdriveMult;
  }

  private tryDash() {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;
    const chassis = CHASSIS_CATALOG[this.playerChassis];
    let dx = 0;
    let dz = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dz -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dz += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dz === 0) {
      dx = Math.sin(this.playerYaw);
      dz = Math.cos(this.playerYaw);
    } else {
      const len = Math.hypot(dx, dz);
      dx /= len;
      dz /= len;
    }

    this.dashDirX = dx;
    this.dashDirZ = dz;
    this.dashTimer = 0.18;
    this.dashCooldown = chassis.dashCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, 0.28);
    soundEngine.playDash();
    this.spawnBurst(this.playerX, 0.8, this.playerZ, 0x38bdf8, 12, 6);
  }

  private updatePlayer(dt: number) {
    // Cooldowns & timers
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.flashCooldown = Math.max(0, this.flashCooldown - dt);
    this.overdriveCooldown = Math.max(0, this.overdriveCooldown - dt);
    this.overdriveActive = Math.max(0, this.overdriveActive - dt);
    this.allyCooldown = Math.max(0, this.allyCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.playerEnergy = Math.min(this.playerMaxEnergy, this.playerEnergy + dt * 7.5);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.waveBannerText = null;
      }
    }

    // Movement vector
    let mx = 0;
    let mz = 0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 28;
      mx = this.dashDirX * dashSpeed * dt;
      mz = this.dashDirZ * dashSpeed * dt;
    } else {
      let ix = 0;
      let iz = 0;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iz -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iz += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;

      if (ix !== 0 || iz !== 0) {
        const len = Math.hypot(ix, iz);
        const spd = this.getMoveSpeed();
        mx = (ix / len) * spd * dt;
        mz = (iz / len) * spd * dt;
        this.walkCycle += dt * spd * 1.15;
      } else {
        this.walkCycle = THREE.MathUtils.damp(this.walkCycle, 0, 10, dt);
      }
    }

    const resolved = this.resolveArenaAndObstacles(this.playerX + mx, this.playerZ + mz, 0.72);
    this.playerX = resolved.x;
    this.playerZ = resolved.z;

    // Animate Cameraman limbs & jetpack glow
    this.playerRig.root.position.set(this.playerX, this.dashTimer > 0 ? 0.35 : 0, this.playerZ);
    const isMoving = Math.abs(mx) + Math.abs(mz) > 0.001;
    const legSwing = isMoving ? Math.sin(this.walkCycle) * 0.55 : 0;
    this.playerRig.leftLeg.rotation.x = legSwing;
    this.playerRig.rightLeg.rotation.x = -legSwing;
    this.playerRig.body.position.y = isMoving ? Math.abs(Math.cos(this.walkCycle)) * 0.08 : 0;

    if (this.playerRig.jetGlowLeft && this.playerRig.jetGlowRight) {
      const glowOpacity = this.dashTimer > 0 || this.overdriveActive > 0 ? 0.9 : isMoving ? 0.3 : 0;
      (this.playerRig.jetGlowLeft.material as THREE.MeshBasicMaterial).opacity = glowOpacity;
      (this.playerRig.jetGlowRight.material as THREE.MeshBasicMaterial).opacity = glowOpacity;
    }

    // Core pulse when Overdrive active
    if (this.playerRig.coreMesh) {
      const mat = this.playerRig.coreMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.overdriveActive > 0 ? 3.2 : 1.6;
    }

    // Firing
    if ((this.mouseDown || this.autoFire || this.heldKeys.has('KeyF')) && this.fireCooldown <= 0) {
      if (!this.autoFire || this.enemies.length > 0) {
        this.fireActiveWeapon();
      }
    }
  }

  private updateAim() {
    if (this.autoFire && !this.mouseDown && this.enemies.length > 0) {
      // Auto-aim at nearest enemy if autofire is toggled on without holding mouse
      let bestDist = Infinity;
      let target: EnemyEntity | null = null;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
        if (d < bestDist) {
          bestDist = d;
          target = e;
        }
      }
      if (target) {
        this.aimWorldX = target.x;
        this.aimWorldZ = target.z;
      }
    } else if (this.hasPointer) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((this.pointerClientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((this.pointerClientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, this.camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _aimTarget)) {
        this.aimWorldX = _aimTarget.x;
        this.aimWorldZ = _aimTarget.z;
      }
    }

    const dx = this.aimWorldX - this.playerX;
    const dz = this.aimWorldZ - this.playerZ;
    if (dx * dx + dz * dz > 0.04) {
      this.playerYaw = Math.atan2(dx, dz);
    }
    this.playerRig.root.rotation.y = this.playerYaw;
    this.aimReticleMesh.position.set(this.aimWorldX, 0.04, this.aimWorldZ);
  }

  private fireActiveWeapon() {
    const cfg = WEAPON_CATALOG[this.activeWeapon];
    const rateMult = (1 + this.upgradeLevels.fireRate * 0.14) * (this.overdriveActive > 0 ? 1.45 : 1.0);
    this.fireCooldown = 1 / (cfg.fireRate * rateMult);

    this.playerRig.muzzlePoint.getWorldPosition(_vec3);
    const muzzleX = _vec3.x;
    const muzzleY = Math.max(1.0, _vec3.y);
    const muzzleZ = _vec3.z;

    const baseAngle = Math.atan2(this.aimWorldX - this.playerX, this.aimWorldZ - this.playerZ);
    const dmgBase = cfg.damage * this.getDamageMultiplier();
    const colorHex = new THREE.Color(cfg.color).getHex();

    for (let i = 0; i < cfg.pellets; i++) {
      const offset = (Math.random() - 0.5) * cfg.spread;
      const ang = baseAngle + offset;
      const vx = Math.sin(ang) * cfg.projectileSpeed;
      const vz = Math.cos(ang) * cfg.projectileSpeed;

      const geo =
        this.activeWeapon === 'shotgun'
          ? this.sharedGeos.plunger
          : this.activeWeapon === 'plasma'
          ? this.sharedGeos.sphere
          : this.sharedGeos.bolt;

      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(muzzleX, muzzleY, muzzleZ);
      mesh.rotation.y = ang;
      if (this.activeWeapon === 'shotgun') {
        mesh.rotation.x = Math.PI / 2;
      }
      if (this.activeWeapon === 'railgun') {
        mesh.scale.set(1.2, 1.2, 3.2);
      } else if (this.activeWeapon === 'plasma') {
        mesh.scale.setScalar(1.65);
      }
      this.scene.add(mesh);

      this.projectiles.push({
        mesh,
        x: muzzleX,
        y: muzzleY,
        z: muzzleZ,
        vx,
        vy: 0,
        vz,
        damage: dmgBase,
        life: cfg.range / cfg.projectileSpeed,
        fromEnemy: false,
        pierceLeft: cfg.pierce,
        splashRadius: cfg.splashRadius,
        hitIds: new Set<number>(),
        color: colorHex,
      });
    }

    // Muzzle spark & subtle recoil kick
    this.spawnBurst(muzzleX, muzzleY, muzzleZ, colorHex, 4, 4);
    this.addShake(this.activeWeapon === 'pulse' ? 0.04 : 0.11);
    soundEngine.playShoot(this.activeWeapon);
  }

  private updateWaveDirector(dt: number) {
    if (this.waveState === 'combat') {
      if (this.waveToSpawn.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.enemies.length < 24) {
          const next = this.waveToSpawn.shift()!;
          this.spawnEnemy(next);
          this.spawnTimer = Math.max(0.28, 1.05 - this.wave * 0.06);
        }
      } else if (this.enemies.length === 0) {
        // Wave cleared!
        if (this.wave >= MAX_WAVES) {
          this.finishRun(true);
          return;
        }
        this.waveState = 'intermission';
        this.intermissionTimer = 6.5;
        this.waveBannerText = TRANSLATIONS[this.saveData.language].waveBannerCleared(this.wave);
        this.waveBannerTimer = 4.0;
        const clearBonus = 30 + this.wave * 10;
        this.playerScrap += clearBonus;
        this.creditsEarned += 20 + this.wave * 5;
        soundEngine.playWaveBanner(false);
        this.emitHud();
      }
    } else if (this.waveState === 'intermission') {
      this.intermissionTimer -= dt;
      if (this.intermissionTimer <= 0) {
        this.startWave(this.wave + 1);
      }
    }
  }

  private updateAllies(dt: number) {
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.rig.root);
        this.allies.splice(i, 1);
        continue;
      }

      a.pulsePhase += dt * 4;
      a.fireCooldown -= dt;

      // Find nearest enemy
      let nearest: EnemyEntity | null = null;
      let bestDist = 14;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - a.x, e.z - a.z);
        if (d < bestDist) {
          bestDist = d;
          nearest = e;
        }
      }

      if (nearest) {
        const ang = Math.atan2(nearest.x - a.x, nearest.z - a.z);
        a.rig.turretHead.rotation.y = ang;

        if (a.fireCooldown <= 0) {
          if (a.type === 'speakerman') {
            // Sonic shockwave knocks back & damages nearby toilets
            a.fireCooldown = 1.6;
            this.spawnShockwave(a.x, 0.3, a.z, 6.5, 0xf43f5e);
            for (const e of this.enemies) {
              const d = Math.hypot(e.x - a.x, e.z - a.z);
              if (d <= 6.8) {
                const push = d > 0.1 ? 3.5 / d : 0;
                e.x += (e.x - a.x) * push * 0.4;
                e.z += (e.z - a.z) * push * 0.4;
                this.damageEnemy(e, 26, false);
              }
            }
          } else {
            // TV Man stuns & slows nearby toilets with purple pulse
            a.fireCooldown = 1.9;
            this.spawnShockwave(a.x, 0.5, a.z, 8.0, 0xa855f7);
            for (const e of this.enemies) {
              const d = Math.hypot(e.x - a.x, e.z - a.z);
              if (d <= 8.2) {
                e.slowTimer = Math.max(e.slowTimer, 2.5);
                this.damageEnemy(e, 18, false);
              }
            }
          }
        }
      } else {
        a.rig.turretHead.rotation.y += dt * 1.2;
      }
    }
  }

  private updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.bobPhase += dt * (e.type === 'jetpack' ? 9 : 7);
      e.squash = THREE.MathUtils.damp(e.squash, 1, 14, dt);

      // Hit flash restore
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        if (e.hitFlashTimer <= 0) {
          e.rig.flashMeshes.forEach((m) => {
            const mat = m.material as THREE.MeshStandardMaterial;
            if (mat.emissive) mat.emissive.setHex(0x000000);
          });
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.rig.headGroup.rotation.z = Math.sin(e.bobPhase * 3) * 0.25;
        continue;
      }
      e.rig.headGroup.rotation.z = 0;

      const slowFactor = e.slowTimer > 0 ? 0.5 : 1.0;
      if (e.slowTimer > 0) e.slowTimer -= dt;

      const dx = this.playerX - e.x;
      const dz = this.playerZ - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const yaw = Math.atan2(dx, dz);
      e.rig.root.rotation.y = yaw;

      // Ranged / Telegraphed Attack Logic
      e.attackCooldown -= dt;

      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          // Execute telegraphed attack!
          if (e.type === 'boss') {
            this.spawnHazardZone(e.x, e.z, 6.2, 0.85, e.damage * 1.25);
            this.spawnShockwave(e.x, 0.2, e.z, 6.2, 0xfbbf24);
          } else if (e.type === 'tank') {
            this.spawnHazardZone(e.windupTargetX, e.windupTargetZ, 3.3, 1.05, e.damage);
          }
          if (e.telegraphMesh) {
            e.rig.root.remove(e.telegraphMesh);
            e.telegraphMesh = undefined;
          }
        }
      } else {
        // Movement
        const desiredStopDist = e.type === 'strider' ? 11.5 : e.type === 'tank' ? 14.0 : 1.1;
        if (dist > desiredStopDist) {
          const step = e.speed * slowFactor * dt;
          let nx = e.x + (dx / dist) * step;
          let nz = e.z + (dz / dist) * step;

          // Light separation from other toilets
          for (let j = 0; j < this.enemies.length; j++) {
            if (i === j) continue;
            const other = this.enemies[j];
            const sdx = nx - other.x;
            const sdz = nz - other.z;
            const sd = Math.hypot(sdx, sdz);
            const minSep = e.radius + other.radius;
            if (sd > 0.001 && sd < minSep) {
              const push = (minSep - sd) * 0.35;
              nx += (sdx / sd) * push;
              nz += (sdz / sd) * push;
            }
          }

          const resolved = this.resolveArenaAndObstacles(nx, nz, e.radius);
          e.x = resolved.x;
          e.z = resolved.z;
        }

        // Trigger special attacks
        if (e.attackCooldown <= 0) {
          if (e.type === 'strider' && dist < 19) {
            e.attackCooldown = 2.1;
            this.fireEnemyBolt(e, 18, 0xa3e635);
          } else if (e.type === 'tank' && dist < 22) {
            e.attackCooldown = 3.2;
            e.windupDuration = 0.65;
            e.windupTimer = 0.65;
            e.windupTargetX = this.playerX;
            e.windupTargetZ = this.playerZ;
            this.spawnHazardZone(this.playerX, this.playerZ, 3.3, 1.15, e.damage);
          } else if (e.type === 'boss') {
            if (dist < 7.5) {
              e.attackCooldown = 3.6;
              e.windupDuration = 0.75;
              e.windupTimer = 0.75;
              // Visual ring around boss
              const ring = new THREE.Mesh(
                new THREE.RingGeometry(4.2, 6.2, 32),
                new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
              );
              ring.rotation.x = -Math.PI / 2;
              ring.position.y = 0.06;
              e.rig.root.add(ring);
              e.telegraphMesh = ring;
            } else {
              e.attackCooldown = 1.65;
              this.fireEnemyBolt(e, 21, 0xef4444);
            }
          }
        }
      }

      // Contact melee damage to player
      if (dist < e.radius + 0.78) {
        this.damagePlayer(e.damage);
        // Knock enemy back slightly
        e.x -= (dx / dist) * 0.9;
        e.z -= (dz / dist) * 0.9;
      }

      // Apply rig transforms & procedural bobbing
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.toiletBody.scale.y = e.rig.toiletBody.scale.x * e.squash;
      e.rig.headGroup.position.y = 0.92 + Math.sin(e.bobPhase) * 0.08;
      if (e.rig.legs) {
        e.rig.legs.forEach((leg, li) => {
          leg.rotation.z = Math.sin(e.bobPhase * 1.4 + li * 1.5) * 0.22;
        });
      }
    }
  }

  private fireEnemyBolt(e: EnemyEntity, speed: number, color: number) {
    const dx = this.playerX - e.x;
    const dz = this.playerZ - e.z;
    const dist = Math.hypot(dx, dz) || 1;
    const vx = (dx / dist) * speed;
    const vz = (dz / dist) * speed;

    const mesh = new THREE.Mesh(this.sharedGeos.sphere, new THREE.MeshBasicMaterial({ color }));
    const y = e.type === 'boss' ? 2.6 : 1.3;
    mesh.position.set(e.x, y, e.z);
    mesh.scale.setScalar(e.type === 'boss' ? 1.8 : 1.15);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      x: e.x,
      y,
      z: e.z,
      vx,
      vy: 0,
      vz,
      damage: e.damage,
      life: 2.2,
      fromEnemy: true,
      pierceLeft: 0,
      splashRadius: 0,
      hitIds: new Set(),
      color,
    });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let remove = p.life <= 0 || Math.abs(p.x) > ARENA_HALF_SIZE + 2 || Math.abs(p.z) > ARENA_HALF_SIZE + 2;

      // Obstacle hit check
      if (!remove) {
        for (const obs of this.obstacles) {
          if (Math.hypot(p.x - obs.x, p.z - obs.z) < obs.radius) {
            remove = true;
            if (p.splashRadius > 0) this.detonateSplash(p);
            else this.spawnBurst(p.x, p.y, p.z, p.color, 5, 5);
            break;
          }
        }
      }

      if (!remove) {
        if (p.fromEnemy) {
          if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 0.85) {
            this.damagePlayer(p.damage);
            remove = true;
            this.spawnBurst(p.x, p.y, p.z, p.color, 6, 6);
          }
        } else {
          for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
            const e = this.enemies[ei];
            if (p.hitIds.has(e.id)) continue;
            if (Math.hypot(p.x - e.x, p.z - e.z) < e.radius + 0.45) {
              p.hitIds.add(e.id);
              if (p.splashRadius > 0) {
                this.detonateSplash(p);
                remove = true;
                break;
              } else {
                const critChance = 0.08 + this.upgradeLevels.critChance * 0.07;
                const isCrit = Math.random() < critChance;
                this.damageEnemy(e, p.damage * (isCrit ? 1.75 : 1), isCrit);
                if (p.pierceLeft > 0) {
                  p.pierceLeft -= 1;
                } else {
                  remove = true;
                  break;
                }
              }
            }
          }
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateSplash(p: Projectile) {
    soundEngine.playExplosion();
    this.spawnShockwave(p.x, 0.25, p.z, p.splashRadius, p.color);
    this.spawnBurst(p.x, p.y, p.z, p.color, 18, 12);
    this.addShake(0.32);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);

    const critChance = 0.08 + this.upgradeLevels.critChance * 0.07;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d <= p.splashRadius + e.radius) {
        const falloff = 1 - Math.min(0.5, d / (p.splashRadius * 2));
        const isCrit = Math.random() < critChance;
        this.damageEnemy(e, p.damage * falloff * (isCrit ? 1.65 : 1), isCrit);
      }
    }
  }

  private damageEnemy(e: EnemyEntity, rawDmg: number, isCrit: boolean) {
    const dmg = Math.round(rawDmg);
    e.hp -= dmg;
    e.squash = 0.74;
    e.hitFlashTimer = 0.09;
    e.rig.flashMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat.emissive) mat.emissive.setHex(isCrit ? 0xfacc15 : 0xffffff);
    });

    soundEngine.playHit(isCrit);
    this.emitFloatingText(e.x, 1.9, e.z, `${dmg}${isCrit ? '!' : ''}`, isCrit ? '#facc15' : '#e2e8f0', isCrit);

    if (e.hp <= 0) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: EnemyEntity) {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);
    this.scene.remove(e.rig.root);

    const isBoss = e.type === 'boss';
    soundEngine.playFlush(isBoss);
    this.spawnBurst(e.x, 1.0, e.z, isBoss ? 0xfacc15 : 0xf8fafc, isBoss ? 34 : 14, isBoss ? 14 : 9);
    this.spawnShockwave(e.x, 0.2, e.z, isBoss ? 7.5 : 2.6, isBoss ? 0xfacc15 : 0x38bdf8);

    if (isBoss) {
      this.addShake(0.65);
      this.hitstopTimer = 0.065;
    }

    this.combo += 1;
    this.comboTimer = 3.5;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.flushedCount += 1;

    const diffMult = DIFFICULTY_CONFIG[this.difficulty].rewardMult;
    const scrapBonus = 1 + this.saveData.metaUpgrades.scrapBonus * 0.1;
    const comboMult = 1 + Math.min(2.5, this.combo * 0.06);

    const gainedScore = Math.round(e.scoreValue * comboMult * diffMult);
    const gainedScrap = Math.round(e.scrapValue * scrapBonus);
    this.playerScore += gainedScore;
    this.playerScrap += gainedScrap;
    this.creditsEarned += Math.max(1, Math.round((isBoss ? 65 : 3) * diffMult));

    // Drop Pickups
    if (isBoss || Math.random() < 0.24) {
      const roll = Math.random();
      const kind: PickupKind = roll < 0.35 ? 'scrap' : roll < 0.65 ? 'energy' : roll < 0.9 ? 'health' : 'overcharge';
      this.spawnPickup(kind, e.x, e.z);
    }
  }

  private damagePlayer(amount: number) {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.invulnTimer = 0.55;
    this.addShake(0.35);
    soundEngine.playPlayerHurt();
    this.emitFloatingText(this.playerX, 2.2, this.playerZ, `-${amount}`, '#ef4444', false);

    if (this.playerHp <= 0) {
      this.finishRun(false);
    }
  }

  private finishRun(victory: boolean) {
    this.phase = victory ? 'victory' : 'gameover';
    this.heldKeys.clear();
    this.mouseDown = false;
    this.aimReticleMesh.visible = false;
    const bonus = victory ? 150 : 0;
    this.creditsEarned += bonus;
    this.emitHud();
    this.callbacks.onRunComplete({
      victory,
      score: this.playerScore,
      wave: this.wave,
      flushed: this.flushedCount,
      maxCombo: this.maxCombo,
      creditsEarned: this.creditsEarned,
    });
  }

  private updateHazards(dt: number) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;
      const pct = Math.min(1, 1 - h.timer / h.duration);
      h.mesh.scale.setScalar(0.35 + pct * 0.65);

      if (h.timer <= 0) {
        soundEngine.playExplosion();
        this.spawnBurst(h.x, 0.4, h.z, 0xef4444, 16, 10);
        this.spawnShockwave(h.x, 0.2, h.z, h.radius, 0xf97316);
        this.addShake(0.35);

        if (Math.hypot(this.playerX - h.x, this.playerZ - h.z) <= h.radius) {
          this.damagePlayer(h.damage);
        }

        this.scene.remove(h.mesh);
        (h.mesh.material as THREE.Material).dispose();
        h.mesh.geometry.dispose();
        this.hazards.splice(i, 1);
      }
    }
  }

  private spawnHazardZone(x: number, z: number, radius: number, duration: number, damage: number) {
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.warningRing,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.05, z);
    this.scene.add(mesh);

    this.hazards.push({ mesh, x, z, radius, timer: duration, duration, damage });
  }

  private spawnPickup(kind: PickupKind, x: number, z: number) {
    const mesh = createPickupModel(kind);
    mesh.position.set(x, 0.65, z);
    this.scene.add(mesh);
    this.pickups.push({ kind, mesh, x, z, life: 16, bobPhase: Math.random() * 6 });
  }

  private updatePickups(dt: number) {
    const magnetRange = 3.2 + this.upgradeLevels.magnet * 1.4;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bobPhase += dt * 3.5;
      pk.mesh.rotation.y += dt * 2.2;
      pk.mesh.position.y = 0.65 + Math.sin(pk.bobPhase) * 0.16;

      const dx = this.playerX - pk.x;
      const dz = this.playerZ - pk.z;
      const dist = Math.hypot(dx, dz);

      if (dist < magnetRange && dist > 0.05) {
        const pull = 12 * dt;
        pk.x += (dx / dist) * pull;
        pk.z += (dz / dist) * pull;
        pk.mesh.position.x = pk.x;
        pk.mesh.position.z = pk.z;
      }

      if (dist < 1.1) {
        soundEngine.playPickup();
        const tr = TRANSLATIONS[this.saveData.language];
        if (pk.kind === 'health') {
          const heal = 28;
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
          this.emitFloatingText(pk.x, 1.8, pk.z, tr.pickupHp(heal), '#22c55e');
        } else if (pk.kind === 'energy') {
          this.playerEnergy = Math.min(this.playerMaxEnergy, this.playerEnergy + 35);
          this.emitFloatingText(pk.x, 1.8, pk.z, tr.pickupEnergy, '#38bdf8');
        } else if (pk.kind === 'scrap') {
          this.playerScrap += 20;
          this.emitFloatingText(pk.x, 1.8, pk.z, tr.pickupScrap, '#facc15');
        } else {
          this.overdriveActive = Math.max(this.overdriveActive, 4.5);
          this.emitFloatingText(pk.x, 1.8, pk.z, tr.pickupOvercharge, '#f97316', true);
        }
        this.scene.remove(pk.mesh);
        this.pickups.splice(i, 1);
      } else if (pk.life <= 0) {
        this.scene.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) break;
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(this.sharedGeos.shard, mat);
      mesh.position.set(x, y, z);
      const scale = 0.6 + Math.random() * 0.9;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);

      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * speed * 0.6,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: 18,
        spin: (Math.random() - 0.5) * 14,
        scaleRate: 1.4,
      });
    }
  }

  private spawnShockwave(x: number, y: number, z: number, maxScale: number, color: number) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedGeos.ring, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.4);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: 0.35, maxLife: 0.35, maxScale });
  }

  private updateParticlesAndRings(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      p.mesh.scale.multiplyScalar(Math.max(0.01, 1 - p.scaleRate * dt));

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const r = this.shockwaves[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(0.4 + t * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number) {
    let targetCamX = this.playerX;
    let targetCamY = 18.5;
    let targetCamZ = this.playerZ + 14.5;
    let lookX = this.playerX;
    let lookY = 1.2;
    let lookZ = this.playerZ - 1.5;

    if (this.cameraMode === 'chase') {
      // Dynamic over-the-shoulder action chase cam
      const backDist = 9.5;
      targetCamX = this.playerX - Math.sin(this.playerYaw) * backDist;
      targetCamY = 6.2;
      targetCamZ = this.playerZ - Math.cos(this.playerYaw) * backDist;
      lookX = this.playerX + Math.sin(this.playerYaw) * 6;
      lookY = 1.6;
      lookZ = this.playerZ + Math.cos(this.playerYaw) * 6;
    }

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetCamX, 8, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, targetCamY, 8, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetCamZ, 8, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, lookX, 10, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, lookY, 10, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, lookZ, 10, dt);

    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 14, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private addShake(amount: number) {
    this.shakeIntensity = Math.min(1.1, this.shakeIntensity + amount);
  }

  private resolveArenaAndObstacles(x: number, z: number, radius: number): { x: number; z: number } {
    const limit = ARENA_HALF_SIZE - radius - 0.3;
    let rx = Math.max(-limit, Math.min(limit, x));
    let rz = Math.max(-limit, Math.min(limit, z));

    for (const obs of this.obstacles) {
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const dist = Math.hypot(dx, dz);
      const minD = radius + obs.radius;
      if (dist < minD) {
        if (dist > 0.001) {
          rx = obs.x + (dx / dist) * minD;
          rz = obs.z + (dz / dist) * minD;
        } else {
          rx = obs.x + minD;
        }
      }
    }
    return { x: rx, z: rz };
  }

  private emitFloatingText(wx: number, wy: number, wz: number, text: string, color: string, crit = false) {
    _projVec.set(wx, wy, wz);
    _projVec.project(this.camera);
    if (_projVec.z > 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const sx = ((_projVec.x + 1) / 2) * w;
    const sy = (-(_projVec.y - 1) / 2) * h;

    this.callbacks.onFloatingText({
      id: this.floatingTextSeq++,
      text,
      x: sx,
      y: sy,
      color,
      crit,
      createdAt: performance.now(),
    });
  }

  private emitHud() {
    const boss = this.enemies.find((e) => e.type === 'boss');
    const chassis = CHASSIS_CATALOG[this.playerChassis];
    this.callbacks.onHudUpdate({
      phase: this.phase,
      hp: Math.ceil(this.playerHp),
      maxHp: this.playerMaxHp,
      energy: Math.floor(this.playerEnergy),
      maxEnergy: this.playerMaxEnergy,
      scrap: this.playerScrap,
      score: this.playerScore,
      combo: this.combo,
      comboTimer: this.comboTimer,
      wave: this.wave,
      maxWaves: MAX_WAVES,
      enemiesRemaining: this.enemies.length + this.waveToSpawn.length,
      waveState: this.waveState,
      intermissionTimer: Math.max(0, this.intermissionTimer),
      activeWeapon: this.activeWeapon,
      unlockedRunWeapons: [...this.unlockedRunWeapons],
      dashCooldown: this.dashCooldown,
      dashMaxCooldown: chassis.dashCooldown,
      flashCooldown: this.flashCooldown,
      flashMaxCooldown: 8.0,
      overdriveCooldown: this.overdriveCooldown,
      overdriveMaxCooldown: 14.0,
      overdriveActive: this.overdriveActive,
      allyCount: this.allies.length,
      allyMaxCount: 3,
      allyCooldown: this.allyCooldown,
      bossActive: Boolean(boss),
      bossName: TRANSLATIONS[this.saveData.language].bossName,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      flushedCount: this.flushedCount,
      maxCombo: this.maxCombo,
      creditsEarned: this.creditsEarned,
      upgradeLevels: { ...this.upgradeLevels },
      waveBannerText: this.waveBannerText,
    });
  }

  private clearCombatEntities() {
    this.enemies.forEach((e) => this.scene.remove(e.rig.root));
    this.enemies = [];
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.projectiles = [];
    this.allies.forEach((a) => this.scene.remove(a.rig.root));
    this.allies = [];
    this.pickups.forEach((pk) => this.scene.remove(pk.mesh));
    this.pickups = [];
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.particles = [];
    this.shockwaves.forEach((r) => {
      this.scene.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
    });
    this.shockwaves = [];
    this.hazards.forEach((h) => {
      this.scene.remove(h.mesh);
      (h.mesh.material as THREE.Material).dispose();
      h.mesh.geometry.dispose();
    });
    this.hazards = [];
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.clearCombatEntities();
    this.clearTitleDemoToilets();
    this.arenaDispose();
    Object.values(this.sharedGeos).forEach((g) => g.dispose());
    Object.values(this.textures).forEach((t) => t.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
