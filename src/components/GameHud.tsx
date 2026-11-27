import React from 'react';
import {
  Camera,
  Pause,
  Radio,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import {
  CameraMode,
  FloatingTextEvent,
  HudSnapshot,
  LanguageId,
  WEAPON_CATALOG,
  WeaponId,
} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  floatingTexts: FloatingTextEvent[];
  muted: boolean;
  cameraMode: CameraMode;
  language: LanguageId;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onPause: () => void;
  onOpenShop: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onTriggerFlashbang: () => void;
  onTriggerOverdrive: () => void;
  onDeployAlly: (type: 'speakerman' | 'tvman') => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  floatingTexts,
  muted,
  cameraMode,
  language,
  onToggleMute,
  onToggleCamera,
  onPause,
  onOpenShop,
  onSelectWeapon,
  onTriggerFlashbang,
  onTriggerOverdrive,
  onDeployAlly,
}) => {
  const tr = TRANSLATIONS[language];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const bossPct = hud.bossActive ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Floating Damage & Pickup Numbers */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {floatingTexts.map((ft) => (
          <div
            key={ft.id}
            style={{
              left: `${ft.x}px`,
              top: `${ft.y}px`,
              color: ft.color,
              transform: 'translate(-50%, -100%)',
            }}
            className={`absolute font-mono-num font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] transition-opacity duration-300 ${
              ft.crit ? 'text-lg' : 'text-sm'
            }`}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* Top Perimeter Status Clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Vitals & Score */}
        <div className="bg-[#090e18]/86 border border-white/12 rounded-lg p-3 w-64 space-y-2">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                {tr.hullIntegrity}
              </span>
              <span className="font-mono-num text-slate-100 font-bold">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-sm overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                {tr.coreEnergy}
              </span>
              <span className="font-mono-num text-sky-300 font-bold">{hud.energy}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden">
              <div className="h-full bg-sky-400 transition-all duration-150" style={{ width: `${enPct}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-white/10 text-xs">
            <span className="font-mono-num font-bold text-slate-100">
              {hud.score.toLocaleString()} {tr.pts}
            </span>
            {hud.combo > 1 ? (
              <span className="font-mono-num font-bold text-amber-400">
                {hud.combo}x {tr.combo}
              </span>
            ) : (
              <span className="font-mono-num text-slate-400">
                {hud.flushedCount} {tr.flushed}
              </span>
            )}
          </div>
        </div>

        {/* Top-Center: Wave Tracker & Boss Bar */}
        <div className="flex flex-col items-center gap-2">
          <div className="bg-[#090e18]/86 border border-white/12 rounded-lg px-4 py-2 flex items-center gap-3 text-xs">
            <span className="font-display font-bold text-sm text-white tracking-wide">
              {tr.wave} {hud.wave} / {hud.maxWaves}
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            {hud.waveState === 'combat' ? (
              <span className="font-mono-num text-rose-300 font-semibold">
                {hud.enemiesRemaining} {tr.hostiles}
              </span>
            ) : (
              <span className="font-mono-num text-emerald-300 font-semibold">
                {tr.nextWaveIn} {hud.intermissionTimer.toFixed(1)}s
              </span>
            )}
          </div>

          {hud.bossActive && (
            <div className="bg-[#090e18]/92 border border-rose-500/40 rounded-lg px-4 py-2 w-72 md:w-96">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-display font-bold text-rose-400 tracking-wide">{hud.bossName}</span>
                <span className="font-mono-num text-slate-200 font-bold">
                  {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
                </span>
              </div>
              <div className="h-2.5 bg-slate-800 rounded-sm overflow-hidden">
                <div className="h-full bg-rose-500 transition-all duration-100" style={{ width: `${bossPct}%` }} />
              </div>
            </div>
          )}

          {hud.waveBannerText && (
            <div className="bg-[#090e18]/90 border border-sky-400/40 rounded-lg px-5 py-2 text-sm font-display font-bold tracking-wider text-sky-300">
              {hud.waveBannerText}
            </div>
          )}
        </div>

        {/* Top-Right: Scrap & Tactical Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="bg-[#090e18]/86 border border-white/12 rounded-lg px-3.5 py-2 text-xs flex items-center gap-3">
            <span className="font-mono-num font-bold text-amber-400">
              {hud.scrap} {tr.scrap}
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono-num text-sky-300">+{hud.creditsEarned} Cr</span>
          </div>

          {hud.waveState === 'intermission' && (
            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{tr.upgradeHotKey}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCamera}
            title={`${tr.cameraPerspective}: ${cameraMode === 'tactical' ? tr.camTactical : tr.camChase}`}
            className="bg-[#090e18]/86 hover:bg-slate-800 border border-white/12 p-2 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4 text-sky-400" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="bg-[#090e18]/86 hover:bg-slate-800 border border-white/12 p-2 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="bg-[#090e18]/86 hover:bg-slate-800 border border-white/12 p-2 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Compact Action & Weapon Dock */}
      <div className="flex items-end justify-center">
        <div className="pointer-events-auto bg-[#090e18]/88 border border-white/12 rounded-xl px-3 py-2 flex flex-wrap items-center justify-center gap-2">
          {(['pulse', 'shotgun', 'railgun', 'plasma'] as WeaponId[]).map((wId) => {
            const cfg = WEAPON_CATALOG[wId];
            const unlocked = hud.unlockedRunWeapons.includes(wId);
            const active = hud.activeWeapon === wId;
            return (
              <button
                key={wId}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectWeapon(wId)}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-white'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span className="font-mono-num text-[11px] text-sky-400">[{cfg.hotkey}]</span>
                  <span>{tr.weapons[wId].short}</span>
                </div>
              </button>
            );
          })}

          <div className="w-px h-6 bg-white/15 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={onTriggerFlashbang}
            disabled={hud.flashCooldown > 0 || hud.energy < 30}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/80 hover:border-sky-400/60 text-xs text-slate-200 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>{tr.flashBtn}</span>
            {hud.flashCooldown > 0 && (
              <span className="font-mono-num text-amber-400">{hud.flashCooldown.toFixed(0)}s</span>
            )}
          </button>

          <button
            type="button"
            onClick={onTriggerOverdrive}
            disabled={hud.overdriveCooldown > 0 || hud.energy < 40}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/80 hover:border-amber-400/60 text-xs text-slate-200 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {hud.overdriveActive > 0 ? `${tr.activeLabel} ${hud.overdriveActive.toFixed(0)}s` : tr.overdriveBtn}
            </span>
            {hud.overdriveCooldown > 0 && hud.overdriveActive <= 0 && (
              <span className="font-mono-num text-amber-400">{hud.overdriveCooldown.toFixed(0)}s</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onDeployAlly('speakerman')}
            disabled={hud.scrap < 35 || hud.allyCount >= hud.allyMaxCount || hud.allyCooldown > 0}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/80 hover:border-rose-400/60 text-xs text-slate-200 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Radio className="w-3.5 h-3.5 text-rose-400" />
            <span>{tr.speakerAllyBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onDeployAlly('tvman')}
            disabled={hud.scrap < 45 || hud.allyCount >= hud.allyMaxCount || hud.allyCooldown > 0}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/80 hover:border-purple-400/60 text-xs text-slate-200 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Radio className="w-3.5 h-3.5 text-purple-400" />
            <span>{tr.tvDroneBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
