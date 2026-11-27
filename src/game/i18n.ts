import { ChassisId, DifficultyId, LanguageId, MetaUpgradeLevels, RunUpgradeLevels, WeaponId } from './types';

export interface Translations {
  titleTagline: string;
  credits: string;
  bestWave: string;
  highScore: string;
  fieldCodex: string;
  activeChassis: string;
  difficulty: string;
  deployToPlaza: string;
  armory: string;
  totalFlushed: string;
  controlsHint: string;

  hullIntegrity: string;
  coreEnergy: string;
  pts: string;
  combo: string;
  flushed: string;
  wave: string;
  hostiles: string;
  nextWaveIn: string;
  scrap: string;
  upgradeHotKey: string;
  flashBtn: string;
  overdriveBtn: string;
  activeLabel: string;
  speakerAllyBtn: string;
  tvDroneBtn: string;
  bossName: string;

  shopTitleRun: string;
  shopTitleArmory: string;
  tabTactical: string;
  tabArmory: string;
  repairKit: string;
  repairDesc: string;
  repairBtn: string;
  combatSuitUpgrades: string;
  fieldWeaponReq: string;
  permEnhancements: string;
  cameramanChassis: string;
  startingArsenal: string;
  maxLabel: string;
  equippedLoadout: string;
  unlockScrap: string;
  activeChassisBtn: string;
  selectChassisBtn: string;
  unlockCredits: string;
  alwaysUnlocked: string;
  unlockPermCredits: string;
  launchWave: string;
  done: string;

  codexTitle: string;
  codexEnemiesTab: string;
  codexArsenalTab: string;
  codexThreat: string;
  codexTip: string;
  codexAlliesHeader: string;
  codexClose: string;

  pauseTitle: string;
  escToResume: string;
  sfxLabel: string;
  mutedLabel: string;
  enabledLabel: string;
  masterVolume: string;
  cameraPerspective: string;
  camTactical: string;
  camChase: string;
  autoFireLabel: string;
  onLabel: string;
  offLabel: string;
  languageLabel: string;
  resumeMission: string;
  restartRun: string;
  mainMenu: string;

  victoryTitle: string;
  defeatTitle: string;
  victoryDesc: string;
  defeatDesc: string;
  finalScore: string;
  waveReached: string;
  toiletsFlushed: string;
  creditsEarned: string;
  peakStreak: string;
  deployAgain: string;
  upgradeArmory: string;

  waveBannerNormal: (w: number, max: number) => string;
  waveBannerBoss: (w: number, isFinal: boolean) => string;
  waveBannerCleared: (w: number) => string;
  pickupHp: (n: number) => string;
  pickupEnergy: string;
  pickupScrap: string;
  pickupOvercharge: string;

  chassis: Record<ChassisId, { name: string; short: string; role: string; desc: string }>;
  weapons: Record<WeaponId, { name: string; short: string; desc: string }>;
  difficulties: Record<DifficultyId, { label: string; desc: string }>;
  runUpgrades: Record<keyof RunUpgradeLevels, { label: string; desc: string }>;
  metaUpgrades: Record<keyof MetaUpgradeLevels, { label: string; desc: string }>;
  enemiesCodex: { name: string; threat: string; behavior: string; counter: string }[];
  alliesCodex: { name: string; cost: string; effect: string }[];
}

export const TRANSLATIONS: Record<LanguageId, Translations> = {
  en: {
    titleTagline:
      'Hold Metro Plaza against relentless waves of Skibidi Toilets. Upgrade optics, deploy Speakerman allies, and defeat the G-Toilet Overlord.',
    credits: 'Credits',
    bestWave: 'Best Wave',
    highScore: 'High Score',
    fieldCodex: 'Field Codex',
    activeChassis: 'Active Cameraman Chassis',
    difficulty: 'Difficulty',
    deployToPlaza: 'Deploy to Plaza',
    armory: 'Armory',
    totalFlushed: 'Total Flushed',
    controlsHint:
      'WASD Move · Mouse Aim & Fire · Space Dash · 1-4 Weapons · Q Flashbang · E Overdrive · R/T Allies · C Camera · Esc Pause',

    hullIntegrity: 'Hull Integrity',
    coreEnergy: 'Core Energy',
    pts: 'pts',
    combo: 'Combo',
    flushed: 'Flushed',
    wave: 'Wave',
    hostiles: 'Hostiles',
    nextWaveIn: 'Next wave in',
    scrap: 'Scrap',
    upgradeHotKey: 'Upgrade (B)',
    flashBtn: 'Flash [Q]',
    overdriveBtn: 'Overdrive [E]',
    activeLabel: 'Active',
    speakerAllyBtn: 'Speaker Ally [R] · 35s',
    tvDroneBtn: 'TV Drone [T] · 45s',
    bossName: 'G-Toilet Overlord',

    shopTitleRun: 'Field Tactical Upgrade Bay',
    shopTitleArmory: 'Alliance Armory & Upgrades',
    tabTactical: 'In-Run Scrap Upgrades',
    tabArmory: 'Permanent Alliance Armory',
    repairKit: 'Nano-Repair Kit',
    repairDesc: 'Restore 45% Hull Integrity',
    repairBtn: 'Repair · 30 Scrap',
    combatSuitUpgrades: 'Combat Suit Upgrades',
    fieldWeaponReq: 'Field Weapon Requisition',
    permEnhancements: 'Permanent Alliance Enhancements',
    cameramanChassis: 'Cameraman Chassis',
    startingArsenal: 'Starting Arsenal Unlocks',
    maxLabel: 'MAX',
    equippedLoadout: 'Equipped in Loadout',
    unlockScrap: 'Unlock',
    activeChassisBtn: 'Active Chassis',
    selectChassisBtn: 'Select Chassis',
    unlockCredits: 'Unlock',
    alwaysUnlocked: 'Always Unlocked',
    unlockPermCredits: 'Unlock Permanently',
    launchWave: 'Launch Wave',
    done: 'Done',

    codexTitle: 'Alliance Field Codex',
    codexEnemiesTab: 'Hostile Toilets',
    codexArsenalTab: 'Weapons & Allies',
    codexThreat: 'Threat',
    codexTip: 'Tactical Tip',
    codexAlliesHeader: 'Deployable Support Units',
    codexClose: 'Close Codex',

    pauseTitle: 'Mission Paused',
    escToResume: 'Esc to resume',
    sfxLabel: 'Sound Effects',
    mutedLabel: 'Muted',
    enabledLabel: 'Enabled',
    masterVolume: 'Master Volume',
    cameraPerspective: 'Camera Perspective (C)',
    camTactical: 'Tactical Arena',
    camChase: '3rd-Person Chase',
    autoFireLabel: 'Auto-Aim & Auto-Fire',
    onLabel: 'On',
    offLabel: 'Off',
    languageLabel: 'Language / Язык',
    resumeMission: 'Resume Mission',
    restartRun: 'Restart Run',
    mainMenu: 'Main Menu',

    victoryTitle: 'Plaza Secured',
    defeatTitle: 'Camera Down',
    victoryDesc: 'G-Toilet Overlord defeated. Metro Plaza is back under Alliance control.',
    defeatDesc: 'Overwhelmed by the Skibidi horde. Use your earned Credits in the Armory.',
    finalScore: 'Final Score',
    waveReached: 'Wave Reached',
    toiletsFlushed: 'Toilets Flushed',
    creditsEarned: 'Credits Earned',
    peakStreak: 'Peak Kill Streak',
    deployAgain: 'Deploy Again',
    upgradeArmory: 'Upgrade Armory',

    waveBannerNormal: (w, max) => `WAVE ${w} OF ${max}`,
    waveBannerBoss: (w, isFinal) =>
      isFinal ? 'FINAL BOSS: G-TOILET OVERLORD' : `WAVE ${w} · G-TOILET TITAN`,
    waveBannerCleared: (w) => `WAVE ${w} CLEARED · PRESS B FOR ARMORY`,
    pickupHp: (n) => `+${n} HP`,
    pickupEnergy: '+35 ENERGY',
    pickupScrap: '+20 SCRAP',
    pickupOvercharge: 'OVERCHARGE!',

    chassis: {
      standard: {
        name: 'Agent Cameraman',
        short: 'Agent',
        role: 'Balanced Vanguard',
        desc: 'Standard-issue Alliance operative with balanced armor, rapid optics, and reliable thrusters.',
      },
      plunger: {
        name: 'Plunger Operative',
        short: 'Plunger',
        role: 'High-Speed Striker',
        desc: 'Agile trench-coat specialist with twin plunger shockwaves, faster dash cooldown, and +15% weapon output.',
      },
      titan: {
        name: 'Titan Cameraman',
        short: 'Titan',
        role: 'Heavy Siege Chassis',
        desc: 'Reinforced heavy frame powered by a glowing Core Reactor. Massive durability and +35% firepower.',
      },
    },
    weapons: {
      pulse: {
        name: 'Optical Pulse Rifle',
        short: 'Optical',
        desc: 'High-velocity cyan energy bolts with crisp accuracy and steady cooling.',
      },
      shotgun: {
        name: 'Plunger Scattergun',
        short: 'Plunger',
        desc: 'Fires a spread of 6 kinetic plungers that shred close-range toilet swarms with heavy knockback.',
      },
      railgun: {
        name: 'Lens Piercer Railgun',
        short: 'Lens',
        desc: 'Hyper-focused optical beam that punches straight through up to 4 lined-up Skibidi Toilets.',
      },
      plasma: {
        name: 'Core Plasma Cannon',
        short: 'Core',
        desc: 'Launches unstable reactor spheres that detonate in a wide porcelain-shattering blast.',
      },
    },
    difficulties: {
      recruit: {
        label: 'Recruit',
        desc: 'Forgiving wave pressure ideal for mastering movement and upgrades.',
      },
      agent: {
        label: 'Agent',
        desc: 'Standard tactical intensity with balanced boss encounters.',
      },
      titan: {
        label: 'Titan',
        desc: 'Relentless toilet hordes, faster bosses, and +40% Alliance Credits.',
      },
    },
    runUpgrades: {
      damage: { label: 'Optical Output', desc: '+16% damage across all weapons' },
      fireRate: { label: 'Cooling Servo', desc: '+14% fire rate' },
      maxHp: { label: 'Composite Armor', desc: '+25 Max HP & heals 35 HP' },
      moveSpeed: { label: 'Jetpack Thrusters', desc: '+8% movement speed' },
      critChance: { label: 'Target Lock Lens', desc: '+7% critical hit chance' },
      magnet: { label: 'Pickup Magnet', desc: '+1.4m pickup attraction radius' },
    },
    metaUpgrades: {
      hullPlating: { label: 'Reinforced Frame', desc: '+20 starting Max HP permanently' },
      opticalCore: { label: 'Overclocked Optics', desc: '+8% permanent weapon damage' },
      servoBoost: { label: 'Titanium Servos', desc: '+6% permanent sprint speed' },
      scrapBonus: { label: 'Salvage Processor', desc: '+10% scrap yield from toilets' },
    },
    enemiesCodex: [
      {
        name: 'Skibidi Grunt',
        threat: 'Low',
        behavior: 'Aggressive melee swarmer. Rushes straight toward Cameramen in packs.',
        counter: 'Pulse Rifle or Plunger Scattergun easily clears clusters.',
      },
      {
        name: 'Jetpack Skibidi',
        threat: 'Medium',
        behavior: 'Equipped with twin exhaust thrusters. Hovers above ground and closes distance rapidly.',
        counter: 'Use Space Dash to kite and Flashbang [Q] to stun mid-flight.',
      },
      {
        name: 'Strider Spider Toilet',
        threat: 'Medium-High',
        behavior: 'Four articulated mechanical legs keep it at mid-range while firing acid energy bolts.',
        counter: 'Strafe perpendicular to incoming bolts and snipe with the Lens Railgun.',
      },
      {
        name: 'Laser Tank Skibidi',
        threat: 'High',
        behavior: 'Armored steel chassis with dual rocket pods. Locks onto your position with red warning rings before detonating.',
        counter: 'Dash out of red ground telegraph circles immediately before impact.',
      },
      {
        name: 'G-Toilet Overlord (Boss)',
        threat: 'Extreme',
        behavior: 'Golden-armored boss appearing on Waves 3, 6, and 10. Fires rapid red laser bolts and executes wide radial slam shockwaves.',
        counter: 'Keep moving, deploy Speakerman/TV allies [R/T], and use Overdrive [E] to burst down armor.',
      },
    ],
    alliesCodex: [
      {
        name: 'Speakerman Sonic Turret [R]',
        cost: '35 Scrap',
        effect: 'Emits periodic sonic shockwaves that damage and knock back nearby Skibidi Toilets for 28 seconds.',
      },
      {
        name: 'TV Man Support Drone [T]',
        cost: '45 Scrap',
        effect: 'Projects wide purple hypnosis waves that slow hostile toilets by 50% and chip down shields for 28 seconds.',
      },
    ],
  },
  ru: {
    titleTagline:
      'Удержите Площадь Метро против волн Скибиди-Туалетов. Прокачивайте оптику, вызывайте Спикерменов и победите G-Туалета Повелителя.',
    credits: 'Кредиты',
    bestWave: 'Макс. волна',
    highScore: 'Рекорд',
    fieldCodex: 'Кодекс',
    activeChassis: 'Активный корпус Камерамена',
    difficulty: 'Сложность',
    deployToPlaza: 'В бой на площадь',
    armory: 'Арсенал',
    totalFlushed: 'Всего смыто',
    controlsHint:
      'WASD Движение · Мышь Прицел и огонь · Space Рывок · 1-4 Оружие · Q Вспышка · E Перегрузка · R/T Союзники · C Камера · Esc Пауза',

    hullIntegrity: 'Прочность брони',
    coreEnergy: 'Энергия ядра',
    pts: 'очк.',
    combo: 'Комбо',
    flushed: 'Смыто',
    wave: 'Волна',
    hostiles: 'Врагов',
    nextWaveIn: 'Следующая через',
    scrap: 'Лом',
    upgradeHotKey: 'Улучшения (B)',
    flashBtn: 'Вспышка [Q]',
    overdriveBtn: 'Форсаж [E]',
    activeLabel: 'Активно',
    speakerAllyBtn: 'Спикермен [R] · 35',
    tvDroneBtn: 'ТВ-Дрон [T] · 45',
    bossName: 'G-Туалет Повелитель',

    shopTitleRun: 'Полевой отсек улучшений',
    shopTitleArmory: 'Арсенал и улучшения Альянса',
    tabTactical: 'Улучшения за Лом (в бою)',
    tabArmory: 'Постоянный Арсенал',
    repairKit: 'Нано-ремкомплект',
    repairDesc: 'Восстанавливает 45% прочности брони',
    repairBtn: 'Ремонт · 30 Лома',
    combatSuitUpgrades: 'Улучшения боевого костюма',
    fieldWeaponReq: 'Запрос вооружения в бою',
    permEnhancements: 'Постоянные модули Альянса',
    cameramanChassis: 'Классы Камераменов',
    startingArsenal: 'Стартовое вооружение',
    maxLabel: 'МАКС',
    equippedLoadout: 'В экипировке',
    unlockScrap: 'Открыть',
    activeChassisBtn: 'Выбран',
    selectChassisBtn: 'Выбрать корпус',
    unlockCredits: 'Открыть',
    alwaysUnlocked: 'Доступно всегда',
    unlockPermCredits: 'Открыть навсегда',
    launchWave: 'Запустить волну',
    done: 'Готово',

    codexTitle: 'Полевой кодекс Альянса',
    codexEnemiesTab: 'Скибиди-враги',
    codexArsenalTab: 'Оружие и союзники',
    codexThreat: 'Угроза',
    codexTip: 'Совет',
    codexAlliesHeader: 'Отряды поддержки',
    codexClose: 'Закрыть кодекс',

    pauseTitle: 'Пауза',
    escToResume: 'Esc — продолжить',
    sfxLabel: 'Звуковые эффекты',
    mutedLabel: 'Выкл.',
    enabledLabel: 'Вкл.',
    masterVolume: 'Громкость',
    cameraPerspective: 'Режим камеры (C)',
    camTactical: 'Тактическая арена',
    camChase: 'От третьего лица',
    autoFireLabel: 'Автоприцел и автоогонь',
    onLabel: 'Вкл.',
    offLabel: 'Выкл.',
    languageLabel: 'Язык / Language',
    resumeMission: 'Продолжить бой',
    restartRun: 'Начать заново',
    mainMenu: 'Главное меню',

    victoryTitle: 'Площадь зачищена',
    defeatTitle: 'Камера уничтожена',
    victoryDesc: 'G-Туалет Повелитель повержен! Площадь Метро снова под контролем Альянса.',
    defeatDesc: 'Скибиди-орда прорвала оборону. Потратьте заработанные Кредиты в Арсенале.',
    finalScore: 'Итоговый счёт',
    waveReached: 'Волна',
    toiletsFlushed: 'Туалетов смыто',
    creditsEarned: 'Заработано кредитов',
    peakStreak: 'Макс. серия убийств',
    deployAgain: 'Снова в бой',
    upgradeArmory: 'В Арсенал',

    waveBannerNormal: (w, max) => `ВОЛНА ${w} ИЗ ${max}`,
    waveBannerBoss: (w, isFinal) =>
      isFinal ? 'ФИНАЛЬНЫЙ БОСС: G-ТУАЛЕТ ПОВЕЛИТЕЛЬ' : `ВОЛНА ${w} · G-ТУАЛЕТ ТИТАН`,
    waveBannerCleared: (w) => `ВОЛНА ${w} ЗАЧИЩЕНА · НАЖМИТЕ B ДЛЯ МАГАЗИНА`,
    pickupHp: (n) => `+${n} ОЗ`,
    pickupEnergy: '+35 ЭНЕРГИЯ',
    pickupScrap: '+20 ЛОМ',
    pickupOvercharge: 'ПЕРЕГРУЗКА!',

    chassis: {
      standard: {
        name: 'Агент Камерамен',
        short: 'Агент',
        role: 'Универсал',
        desc: 'Штатный боец Альянса со сбалансированной бронёй, точной оптикой и надёжными ускорителями.',
      },
      plunger: {
        name: 'Вантузмен',
        short: 'Вантузмен',
        role: 'Скоростной штурмовик',
        desc: 'Ловкий оперативник в плаще с парными вантузами, быстрой перезарядкой рывка и +15% к урону.',
      },
      titan: {
        name: 'Титан Камерамен',
        short: 'Титан',
        role: 'Тяжёлый штурмовой',
        desc: 'Массивный бронированный корпус с реактором в груди. Огромный запас прочности и +35% к огневой мощи.',
      },
    },
    weapons: {
      pulse: {
        name: 'Импульсная винтовка',
        short: 'Импульс',
        desc: 'Скорострельные голубые энергозаряды с высокой точностью и стабильным охлаждением.',
      },
      shotgun: {
        name: 'Вантуз-дробовик',
        short: 'Дробовик',
        desc: 'Выпускает залп из 6 кинетических вантузов, сметающих толпы унитазов в ближнем бою.',
      },
      railgun: {
        name: 'Оптический рельсотрон',
        short: 'Рельсотрон',
        desc: 'Сверхмощный луч, прошивающий насквозь до 4 выстроившихся Скибиди-Туалетов.',
      },
      plasma: {
        name: 'Ядерный плазмомёт',
        short: 'Плазмомёт',
        desc: 'Запускает нестабильные сферы реактора, взрывающиеся широкой ударной волной.',
      },
    },
    difficulties: {
      recruit: {
        label: 'Новобранец',
        desc: 'Умеренный натиск волн — отлично подходит для освоения механик и прокачки.',
      },
      agent: {
        label: 'Агент',
        desc: 'Стандартная тактическая сложность со сбалансированными боями с боссами.',
      },
      titan: {
        label: 'Титан',
        desc: 'Безжалостные орды, быстрые боссы и +40% к награде Кредитами.',
      },
    },
    runUpgrades: {
      damage: { label: 'Мощность оптики', desc: '+16% урона для всего оружия' },
      fireRate: { label: 'Серво-охлаждение', desc: '+14% скорострельности' },
      maxHp: { label: 'Композитная броня', desc: '+25 макс. ОЗ и лечение на 35 ОЗ' },
      moveSpeed: { label: 'Ускорители ранца', desc: '+8% к скорости передвижения' },
      critChance: { label: 'Прицельный объектив', desc: '+7% к шансу критического удара' },
      magnet: { label: 'Магнит трофеев', desc: '+1.4м к радиусу притяжения' },
    },
    metaUpgrades: {
      hullPlating: { label: 'Усиленный каркас', desc: '+20 к стартовой броне навсегда' },
      opticalCore: { label: 'Разогнанная оптика', desc: '+8% к урону оружия навсегда' },
      servoBoost: { label: 'Титановые сервоприводы', desc: '+6% к скорости бега навсегда' },
      scrapBonus: { label: 'Модуль переработки', desc: '+10% к добыче Лома' },
    },
    enemiesCodex: [
      {
        name: 'Обычный Скибиди-Туалет',
        threat: 'Низкая',
        behavior: 'Агрессивный боец ближнего боя. Нападает стаями и таранит Камераменов.',
        counter: 'Импульсная винтовка или Вантуз-дробовик быстро очищают группы.',
      },
      {
        name: 'Реактивный Скибиди (Джетпак)',
        threat: 'Средняя',
        behavior: 'Оснащён парными турбинами. Парит над землёй и стремительно сокращает дистанцию.',
        counter: 'Используйте рывок [Space] для уклонения и Вспышку [Q] для оглушения в полёте.',
      },
      {
        name: 'Паук-Туалет (Страйдер)',
        threat: 'Средне-высокая',
        behavior: 'Четыре механические лапы удерживают дистанцию, пока он стреляет кислотными зарядами.',
        counter: 'Уходите с линии огня по диагонали и снимайте его из Рельсотрона.',
      },
      {
        name: 'Ракетный Танк-Скибиди',
        threat: 'Высокая',
        behavior: 'Тяжёлый стальной корпус с ракетницами. Фиксирует вашу позицию красным кольцом перед взрывом.',
        counter: 'Мгновенно выходите рывком из красных зон предупреждения на земле.',
      },
      {
        name: 'G-Туалет Повелитель (Босс)',
        threat: 'Экстремальная',
        behavior: 'Золотой босс на 3, 6 и 10 волнах. Стреляет красными лазерами и бьёт мощной ударной волной.',
        counter: 'Не стойте на месте, вызывайте Спикерменов/ТВ-дронов [R/T] и включайте Форсаж [E].',
      },
    ],
    alliesCodex: [
      {
        name: 'Турель Спикермена [R]',
        cost: '35 Лома',
        effect: 'Испускает звуковые ударные волны, наносящие урон и отбрасывающие врагов в течение 28 секунд.',
      },
      {
        name: 'Дрон ТВ-Мена [T]',
        cost: '45 Лома',
        effect: 'Проецирует фиолетовые волны гипноза, замедляющие Скибиди-Туалеты на 50% в течение 28 секунд.',
      },
    ],
  },
};
