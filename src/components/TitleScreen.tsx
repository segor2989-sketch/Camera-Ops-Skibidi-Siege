import React from 'react';
import { BookOpen, Globe, Play, Shield, Volume2, VolumeX, Wrench } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import {
  CHASSIS_CATALOG,
  ChassisId,
  DifficultyId,
  LanguageId,
  SaveData,
} from '../game/types';

interface TitleScreenProps {
  saveData: SaveData;
  difficulty: DifficultyId;
  onSelectDifficulty: (d: DifficultyId) => void;
  onSelectChassis: (c: ChassisId) => void;
  onStartGame: () => void;
  onOpenArmory: () => void;
  onOpenCodex: () => void;
  onToggleMute: () => void;
  onChangeLanguage: (lang: LanguageId) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  saveData,
  difficulty,
  onSelectDifficulty,
  onSelectChassis,
  onStartGame,
  onOpenArmory,
  onOpenCodex,
  onToggleMute,
  onChangeLanguage,
}) => {
  const tr = TRANSLATIONS[saveData.language];
  const chassisList = Object.values(CHASSIS_CATALOG);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top Bar: Career Record, Language Toggle & Audio Control */}
      <div className="flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 bg-[#090e18]/88 border border-white/12 px-4 py-2.5 rounded-lg text-xs text-slate-300">
          <span className="font-mono-num text-amber-400 font-bold">
            {saveData.credits.toLocaleString()} {tr.credits}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono-num">
            {tr.bestWave} {saveData.bestWave}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono-num">
            {tr.highScore} {saveData.highScore.toLocaleString()}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {/* Language Switcher EN / RU */}
          <div className="flex items-center bg-[#090e18]/88 border border-white/12 rounded-lg p-1 text-xs">
            <Globe className="w-3.5 h-3.5 text-sky-400 ml-1.5 mr-1.5" />
            {(['en', 'ru'] as LanguageId[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                className={`px-2 py-1 rounded-md font-semibold uppercase transition-colors cursor-pointer ${
                  saveData.language === lang
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenCodex}
            className="flex items-center gap-2 bg-[#090e18]/88 hover:bg-slate-800 border border-white/12 px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-sky-400" />
            <span>{tr.fieldCodex}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={saveData.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center justify-center bg-[#090e18]/88 hover:bg-slate-800 border border-white/12 p-2.5 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            {saveData.muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-sky-400" />
            )}
          </button>
        </div>
      </div>

      {/* Left-Anchored Hero Lockup */}
      <div className="my-auto max-w-md pointer-events-auto bg-[#090e18]/88 border border-white/12 rounded-xl p-6 md:p-7 shadow-2xl">
        <div className="mb-4">
          <svg viewBox="0 0 380 86" className="w-full max-w-[330px] h-auto" aria-label="Camera Ops: Skibidi Siege">
            <defs>
              <linearGradient id="lensGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <rect x="2" y="10" width="52" height="44" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="28" cy="32" r="14" fill="url(#lensGrad)" />
            <circle cx="28" cy="32" r="6" fill="#090d16" />
            <circle cx="24" cy="28" r="2.5" fill="#e0f2fe" />
            <rect x="18" y="4" width="20" height="6" rx="2" fill="#38bdf8" />
            <text
              x="68"
              y="36"
              fill="#f8fafc"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="28"
              letterSpacing="1.5"
            >
              CAMERA OPS
            </text>
            <text
              x="68"
              y="62"
              fill="#38bdf8"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="18"
              letterSpacing="3"
            >
              {saveData.language === 'ru' ? 'ОСАДА СКИБИДИ' : 'SKIBIDI SIEGE'}
            </text>
            <line x1="68" y1="72" x2="368" y2="72" stroke="rgba(56,189,248,0.3)" strokeWidth="1.5" />
          </svg>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed mb-5">{tr.titleTagline}</p>

        {/* Chassis Selector */}
        <div className="mb-4">
          <div className="text-xs font-medium text-slate-400 mb-2">{tr.activeChassis}</div>
          <div className="grid grid-cols-3 gap-2">
            {chassisList.map((ch) => {
              const unlocked = saveData.unlockedChassis.includes(ch.id);
              const selected = saveData.selectedChassis === ch.id;
              const loc = tr.chassis[ch.id];
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onSelectChassis(ch.id)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    selected
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{loc.short}</div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {unlocked ? loc.role : `${ch.unlockCost} Cr`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty Selector */}
        <div className="mb-6">
          <div className="text-xs font-medium text-slate-400 mb-2">{tr.difficulty}</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900/90 rounded-lg border border-white/10">
            {(['recruit', 'agent', 'titan'] as DifficultyId[]).map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDifficulty(d)}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tr.difficulties[d].label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-2">{tr.difficulties[difficulty].desc}</p>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onStartGame}
            className="flex-1 flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm tracking-wide py-3 px-5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{tr.deployToPlaza}</span>
          </button>

          <button
            type="button"
            onClick={onOpenArmory}
            className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-semibold text-sm py-3 px-4 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>{tr.armory}</span>
          </button>
        </div>
      </div>

      {/* Bottom Flat Control Hint Line */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <div className="bg-[#090e18]/80 border border-white/10 px-4 py-2 rounded-lg">{tr.controlsHint}</div>
        <div className="hidden md:flex items-center gap-2 bg-[#090e18]/80 border border-white/10 px-3 py-2 rounded-lg text-slate-300">
          <Shield className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-mono-num">
            {saveData.totalFlushed.toLocaleString()} {tr.totalFlushed}
          </span>
        </div>
      </div>
    </div>
  );
};
