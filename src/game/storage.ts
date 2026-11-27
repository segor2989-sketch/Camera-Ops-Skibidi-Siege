import { ChassisId, LanguageId, MetaUpgradeLevels, SaveData, WeaponId } from './types';

const STORAGE_KEY = 'camera_ops_skibidi_siege_v1';

function detectDefaultLanguage(): LanguageId {
  try {
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ru')) {
      return 'ru';
    }
  } catch {
    // ignore
  }
  return 'en';
}

export const DEFAULT_SAVE: SaveData = {
  credits: 120,
  highScore: 0,
  bestWave: 0,
  totalFlushed: 0,
  unlockedChassis: ['standard'],
  unlockedWeapons: ['pulse'],
  selectedChassis: 'standard',
  metaUpgrades: {
    hullPlating: 0,
    opticalCore: 0,
    servoBoost: 0,
    scrapBonus: 0,
  },
  muted: false,
  volume: 0.65,
  autoFire: false,
  cameraMode: 'tactical',
  language: detectDefaultLanguage(),
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, metaUpgrades: { ...DEFAULT_SAVE.metaUpgrades } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      credits: typeof parsed.credits === 'number' ? Math.max(0, parsed.credits) : DEFAULT_SAVE.credits,
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
      totalFlushed: typeof parsed.totalFlushed === 'number' ? parsed.totalFlushed : 0,
      unlockedChassis: Array.isArray(parsed.unlockedChassis) && parsed.unlockedChassis.length > 0
        ? (parsed.unlockedChassis as ChassisId[])
        : ['standard'],
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? (parsed.unlockedWeapons as WeaponId[])
        : ['pulse'],
      selectedChassis: parsed.selectedChassis ?? 'standard',
      metaUpgrades: {
        hullPlating: parsed.metaUpgrades?.hullPlating ?? 0,
        opticalCore: parsed.metaUpgrades?.opticalCore ?? 0,
        servoBoost: parsed.metaUpgrades?.servoBoost ?? 0,
        scrapBonus: parsed.metaUpgrades?.scrapBonus ?? 0,
      },
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.65,
      autoFire: Boolean(parsed.autoFire),
      cameraMode: parsed.cameraMode === 'chase' ? 'chase' : 'tactical',
      language: parsed.language === 'ru' ? 'ru' : parsed.language === 'en' ? 'en' : detectDefaultLanguage(),
    };
  } catch {
    return { ...DEFAULT_SAVE, metaUpgrades: { ...DEFAULT_SAVE.metaUpgrades } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function getMetaUpgradeCost(key: keyof MetaUpgradeLevels, currentLevel: number): number {
  const base: Record<keyof MetaUpgradeLevels, number> = {
    hullPlating: 60,
    opticalCore: 75,
    servoBoost: 65,
    scrapBonus: 80,
  };
  return Math.round(base[key] * Math.pow(1.45, currentLevel));
}
