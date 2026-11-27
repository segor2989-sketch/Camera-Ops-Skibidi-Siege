import React from 'react';
import { Home, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import { LanguageId, SaveData } from '../game/types';

interface PauseModalProps {
  saveData: SaveData;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onToggleCameraMode: () => void;
  onChangeVolume: (vol: number) => void;
  onChangeLanguage: (lang: LanguageId) => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  saveData,
  onResume,
  onRestart,
  onQuitToTitle,
  onToggleMute,
  onToggleAutoFire,
  onToggleCameraMode,
  onChangeVolume,
  onChangeLanguage,
}) => {
  const tr = TRANSLATIONS[saveData.language];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md bg-[#0b111e] border border-white/15 rounded-xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display font-bold text-2xl text-white">{tr.pauseTitle}</h2>
          <span className="text-xs text-slate-400">{tr.escToResume}</span>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">{tr.languageLabel}</span>
            <div className="flex items-center gap-1 bg-slate-900 border border-white/10 rounded-lg p-0.5 text-xs">
              {(['en', 'ru'] as LanguageId[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLanguage(lang)}
                  className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer ${
                    saveData.language === lang ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">{tr.sfxLabel}</span>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              {saveData.muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>{tr.mutedLabel}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  <span>{tr.enabledLabel}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">{tr.masterVolume}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={saveData.volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="w-40 accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">{tr.cameraPerspective}</span>
            <button
              type="button"
              onClick={onToggleCameraMode}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-sky-300 cursor-pointer"
            >
              {saveData.cameraMode === 'tactical' ? tr.camTactical : tr.camChase}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">{tr.autoFireLabel}</span>
            <button
              type="button"
              onClick={onToggleAutoFire}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                saveData.autoFire
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-slate-800 border-white/10 text-slate-300'
              }`}
            >
              {saveData.autoFire ? tr.onLabel : tr.offLabel}
            </button>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold py-2.5 rounded-lg cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{tr.resumeMission}</span>
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-xs py-2.5 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr.restartRun}</span>
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-xs py-2.5 rounded-lg cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{tr.mainMenu}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RunEndModalProps {
  language: LanguageId;
  victory: boolean;
  score: number;
  wave: number;
  flushed: number;
  maxCombo: number;
  creditsEarned: number;
  onPlayAgain: () => void;
  onOpenArmory: () => void;
  onMainMenu: () => void;
}

export const RunEndModal: React.FC<RunEndModalProps> = ({
  language,
  victory,
  score,
  wave,
  flushed,
  maxCombo,
  creditsEarned,
  onPlayAgain,
  onOpenArmory,
  onMainMenu,
}) => {
  const tr = TRANSLATIONS[language];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-[#0b111e] border border-white/15 rounded-xl p-6 space-y-5 shadow-2xl">
        <div className="text-center space-y-1.5">
          {victory && <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-2" />}
          <h2
            className={`font-display font-bold text-3xl ${
              victory ? 'text-amber-400' : 'text-rose-400'
            }`}
          >
            {victory ? tr.victoryTitle : tr.defeatTitle}
          </h2>
          <p className="text-xs text-slate-400">{victory ? tr.victoryDesc : tr.defeatDesc}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-slate-900/75 border border-white/10 rounded-lg p-4 text-xs">
          <div>
            <div className="text-slate-400">{tr.finalScore}</div>
            <div className="font-mono-num text-lg font-bold text-white mt-0.5">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-slate-400">{tr.waveReached}</div>
            <div className="font-mono-num text-lg font-bold text-sky-400 mt-0.5">{wave} / 10</div>
          </div>
          <div>
            <div className="text-slate-400">{tr.toiletsFlushed}</div>
            <div className="font-mono-num text-lg font-bold text-white mt-0.5">{flushed}</div>
          </div>
          <div>
            <div className="text-slate-400">{tr.creditsEarned}</div>
            <div className="font-mono-num text-lg font-bold text-amber-400 mt-0.5">
              +{creditsEarned} Cr
            </div>
          </div>
          <div className="col-span-2 pt-2 border-t border-white/10 flex items-center justify-between">
            <span className="text-slate-400">{tr.peakStreak}</span>
            <span className="font-mono-num font-bold text-emerald-400">
              {maxCombo}x {tr.combo}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold py-2.5 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{tr.deployAgain}</span>
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenArmory}
              className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-semibold text-xs py-2.5 rounded-lg cursor-pointer"
            >
              {tr.upgradeArmory}
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-xs py-2.5 rounded-lg cursor-pointer"
            >
              {tr.mainMenu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
