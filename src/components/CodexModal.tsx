import React, { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import { LanguageId, WEAPON_CATALOG, WeaponId } from '../game/types';

interface CodexModalProps {
  language: LanguageId;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ language, onClose }) => {
  const tr = TRANSLATIONS[language];
  const [section, setSection] = useState<'enemies' | 'arsenal'>('enemies');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 md:p-6">
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#0b111e] border border-white/15 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-xl text-white">{tr.codexTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-6 pt-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => setSection('enemies')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              section === 'enemies'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tr.codexEnemiesTab}
          </button>
          <button
            type="button"
            onClick={() => setSection('arsenal')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              section === 'arsenal'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tr.codexArsenalTab}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {section === 'enemies' ? (
            tr.enemiesCodex.map((item) => (
              <div key={item.name} className="bg-slate-900/75 border border-white/10 rounded-lg p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-display font-bold text-base text-white">{item.name}</span>
                  <span className="text-xs font-semibold text-amber-400">
                    {tr.codexThreat}: {item.threat}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.behavior}</p>
                <p className="text-xs text-sky-300 mt-2">
                  {tr.codexTip}: {item.counter}
                </p>
              </div>
            ))
          ) : (
            <>
              <div className="space-y-3">
                {(['pulse', 'shotgun', 'railgun', 'plasma'] as WeaponId[]).map((wId) => {
                  const w = WEAPON_CATALOG[wId];
                  const loc = tr.weapons[wId];
                  return (
                    <div key={wId} className="bg-slate-900/75 border border-white/10 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-display font-bold text-base text-white">
                          [{w.hotkey}] {loc.name}
                        </span>
                        <span className="font-mono-num text-xs text-sky-400">
                          DMG {w.damage} · {w.fireRate}/s
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{loc.desc}</p>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 space-y-3">
                <h3 className="text-xs font-semibold text-slate-400">{tr.codexAlliesHeader}</h3>
                {tr.alliesCodex.map((a) => (
                  <div key={a.name} className="bg-slate-900/75 border border-white/10 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-display font-bold text-base text-white">{a.name}</span>
                      <span className="font-mono-num text-xs text-amber-400">{a.cost}</span>
                    </div>
                    <p className="text-xs text-slate-300">{a.effect}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end px-6 py-4 border-t border-white/10 bg-[#090d17]">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm px-5 py-2 rounded-lg cursor-pointer"
          >
            {tr.codexClose}
          </button>
        </div>
      </div>
    </div>
  );
};
