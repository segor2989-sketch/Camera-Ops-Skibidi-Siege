import { useCallback, useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { GameHud } from './components/GameHud';
import { PauseModal, RunEndModal } from './components/PauseAndEndModals';
import { TitleScreen } from './components/TitleScreen';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { soundEngine } from './game/audio';
import { GameEngine } from './game/GameEngine';
import { getMetaUpgradeCost, loadSaveData, persistSaveData } from './game/storage';
import {
  CHASSIS_CATALOG,
  ChassisId,
  DifficultyId,
  FloatingTextEvent,
  HudSnapshot,
  MetaUpgradeLevels,
  RunUpgradeLevels,
  SaveData,
  WEAPON_CATALOG,
  WeaponId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  hp: 120,
  maxHp: 120,
  energy: 100,
  maxEnergy: 100,
  scrap: 0,
  score: 0,
  combo: 0,
  comboTimer: 0,
  wave: 1,
  maxWaves: 10,
  enemiesRemaining: 0,
  waveState: 'combat',
  intermissionTimer: 0,
  activeWeapon: 'pulse',
  unlockedRunWeapons: ['pulse'],
  dashCooldown: 0,
  dashMaxCooldown: 2,
  flashCooldown: 0,
  flashMaxCooldown: 8,
  overdriveCooldown: 0,
  overdriveMaxCooldown: 14,
  overdriveActive: 0,
  allyCount: 0,
  allyMaxCount: 3,
  allyCooldown: 0,
  bossActive: false,
  bossName: 'G-Toilet Overlord',
  bossHp: 0,
  bossMaxHp: 1,
  flushedCount: 0,
  maxCombo: 0,
  creditsEarned: 0,
  upgradeLevels: {
    damage: 0,
    fireRate: 0,
    maxHp: 0,
    moveSpeed: 0,
    critChance: 0,
    magnet: 0,
  },
  waveBannerText: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setMuted(loaded.muted);
    soundEngine.setVolume(loaded.volume);
    return loaded;
  });
  const saveRef = useRef(saveData);
  saveRef.current = saveData;

  const [difficulty, setDifficulty] = useState<DifficultyId>('agent');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextEvent[]>([]);
  const [showTitleArmory, setShowTitleArmory] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [runResult, setRunResult] = useState<{
    victory: boolean;
    score: number;
    wave: number;
    flushed: number;
    maxCombo: number;
    creditsEarned: number;
  } | null>(null);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      soundEngine.setMuted(next.muted);
      soundEngine.setVolume(next.volume);
      engineRef.current?.updateSaveData(next);
      return next;
    });
  }, []);

  // Mount Three.js Engine once inside isolated ref container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new GameEngine(container, saveRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFloatingText: (evt) => {
        setFloatingTexts((prev) => {
          const now = performance.now();
          const filtered = prev.filter((item) => now - item.createdAt < 650).slice(-14);
          return [...filtered, evt];
        });
      },
      onRunComplete: (res) => {
        setRunResult(res);
        updateSave((prev) => ({
          ...prev,
          credits: prev.credits + res.creditsEarned,
          highScore: Math.max(prev.highScore, res.score),
          bestWave: Math.max(prev.bestWave, res.wave),
          totalFlushed: prev.totalFlushed + res.flushed,
        }));
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  // Prune expired floating text numbers smoothly
  useEffect(() => {
    if (floatingTexts.length === 0) return;
    const t = window.setTimeout(() => {
      const now = performance.now();
      setFloatingTexts((prev) => prev.filter((item) => now - item.createdAt < 650));
    }, 180);
    return () => clearTimeout(t);
  }, [floatingTexts]);

  // Keyboard Enter shortcut on Title Screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.phase === 'title' && !showTitleArmory && !showCodex && e.key === 'Enter') {
        soundEngine.unlock();
        setRunResult(null);
        engineRef.current?.startNewRun(difficulty, saveRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase, showTitleArmory, showCodex, difficulty]);

  const handleStartGame = () => {
    soundEngine.unlock();
    setRunResult(null);
    setShowTitleArmory(false);
    setShowCodex(false);
    engineRef.current?.startNewRun(difficulty, saveData);
  };

  const handleToggleMute = () => {
    updateSave((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleToggleCamera = () => {
    updateSave((prev) => ({
      ...prev,
      cameraMode: prev.cameraMode === 'tactical' ? 'chase' : 'tactical',
    }));
  };

  const handleBuyMetaUpgrade = (key: keyof MetaUpgradeLevels) => {
    const lvl = saveData.metaUpgrades[key];
    if (lvl >= 6) return;
    const cost = getMetaUpgradeCost(key, lvl);
    if (saveData.credits < cost) return;
    soundEngine.playUpgrade();
    updateSave((prev) => ({
      ...prev,
      credits: prev.credits - cost,
      metaUpgrades: {
        ...prev.metaUpgrades,
        [key]: prev.metaUpgrades[key] + 1,
      },
    }));
  };

  const handleUnlockChassis = (c: ChassisId) => {
    const cfg = CHASSIS_CATALOG[c];
    if (saveData.unlockedChassis.includes(c) || saveData.credits < cfg.unlockCost) return;
    soundEngine.playUpgrade();
    updateSave((prev) => ({
      ...prev,
      credits: prev.credits - cfg.unlockCost,
      unlockedChassis: [...prev.unlockedChassis, c],
      selectedChassis: c,
    }));
  };

  const handleSelectChassis = (c: ChassisId) => {
    if (!saveData.unlockedChassis.includes(c)) return;
    updateSave((prev) => ({ ...prev, selectedChassis: c }));
  };

  const handleUnlockMetaWeapon = (w: WeaponId) => {
    const cfg = WEAPON_CATALOG[w];
    if (saveData.unlockedWeapons.includes(w) || saveData.credits < cfg.unlockCost) return;
    soundEngine.playUpgrade();
    updateSave((prev) => ({
      ...prev,
      credits: prev.credits - cfg.unlockCost,
      unlockedWeapons: [...prev.unlockedWeapons, w],
    }));
  };

  const handleChangeLanguage = (language: SaveData['language']) => {
    updateSave((prev) => ({ ...prev, language }));
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090d16]">
      {/* Isolated Three.js Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen
          saveData={saveData}
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          onSelectChassis={handleSelectChassis}
          onStartGame={handleStartGame}
          onOpenArmory={() => setShowTitleArmory(true)}
          onOpenCodex={() => setShowCodex(true)}
          onToggleMute={handleToggleMute}
          onChangeLanguage={handleChangeLanguage}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          floatingTexts={floatingTexts}
          muted={saveData.muted}
          cameraMode={saveData.cameraMode}
          language={saveData.language}
          onToggleMute={handleToggleMute}
          onToggleCamera={handleToggleCamera}
          onPause={() => engineRef.current?.pauseGame()}
          onOpenShop={() => engineRef.current?.openShop()}
          onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
          onTriggerFlashbang={() => engineRef.current?.triggerFlashbang()}
          onTriggerOverdrive={() => engineRef.current?.triggerOverdrive()}
          onDeployAlly={(type) => engineRef.current?.triggerDeployAlly(type)}
        />
      )}

      {/* In-Run Upgrade Shop */}
      {hud.phase === 'shop' && (
        <UpgradeShopModal
          mode="run_shop"
          saveData={saveData}
          hud={hud}
          onClose={() => engineRef.current?.resumeGame()}
          onNextWave={() => engineRef.current?.startNextWaveFromShop()}
          onBuyRunUpgrade={(k: keyof RunUpgradeLevels, cost: number) =>
            engineRef.current?.buyRunUpgrade(k, cost)
          }
          onUnlockRunWeapon={(w, cost) => engineRef.current?.unlockRunWeapon(w, cost)}
          onHealInRun={(cost) => engineRef.current?.healInShop(cost)}
          onBuyMetaUpgrade={handleBuyMetaUpgrade}
          onUnlockChassis={handleUnlockChassis}
          onSelectChassis={handleSelectChassis}
          onUnlockMetaWeapon={handleUnlockMetaWeapon}
        />
      )}

      {/* Title Armory Modal */}
      {showTitleArmory && (
        <UpgradeShopModal
          mode="armory"
          saveData={saveData}
          onClose={() => setShowTitleArmory(false)}
          onBuyMetaUpgrade={handleBuyMetaUpgrade}
          onUnlockChassis={handleUnlockChassis}
          onSelectChassis={handleSelectChassis}
          onUnlockMetaWeapon={handleUnlockMetaWeapon}
        />
      )}

      {/* Field Codex Modal */}
      {showCodex && <CodexModal language={saveData.language} onClose={() => setShowCodex(false)} />}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <PauseModal
          saveData={saveData}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={handleStartGame}
          onQuitToTitle={() => {
            setRunResult(null);
            engineRef.current?.returnToTitle();
          }}
          onToggleMute={handleToggleMute}
          onToggleAutoFire={() =>
            updateSave((prev) => ({ ...prev, autoFire: !prev.autoFire }))
          }
          onToggleCameraMode={handleToggleCamera}
          onChangeVolume={(vol) => updateSave((prev) => ({ ...prev, volume: vol }))}
          onChangeLanguage={handleChangeLanguage}
        />
      )}

      {/* Victory / Game Over Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'victory') && runResult && (
        <RunEndModal
          language={saveData.language}
          victory={runResult.victory}
          score={runResult.score}
          wave={runResult.wave}
          flushed={runResult.flushed}
          maxCombo={runResult.maxCombo}
          creditsEarned={runResult.creditsEarned}
          onPlayAgain={handleStartGame}
          onOpenArmory={() => {
            setRunResult(null);
            engineRef.current?.returnToTitle();
            setShowTitleArmory(true);
          }}
          onMainMenu={() => {
            setRunResult(null);
            engineRef.current?.returnToTitle();
          }}
        />
      )}
    </div>
  );
}
