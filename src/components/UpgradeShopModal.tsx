import React, { useState } from 'react';
import { ArrowRight, Check, Heart, Lock, Shield, Wrench, X, Zap } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import { getMetaUpgradeCost } from '../game/storage';
import {
  CHASSIS_CATALOG,
  ChassisId,
  HudSnapshot,
  MetaUpgradeLevels,
  RunUpgradeLevels,
  SaveData,
  WEAPON_CATALOG,
  WeaponId,
} from '../game/types';

interface UpgradeShopModalProps {
  mode: 'armory' | 'run_shop';
  saveData: SaveData;
  hud?: HudSnapshot;
  onClose: () => void;
  onNextWave?: () => void;
  onBuyRunUpgrade?: (key: keyof RunUpgradeLevels, cost: number) => void;
  onUnlockRunWeapon?: (w: WeaponId, cost: number) => void;
  onHealInRun?: (cost: number) => void;
  onBuyMetaUpgrade: (key: keyof MetaUpgradeLevels) => void;
  onUnlockChassis: (c: ChassisId) => void;
  onSelectChassis: (c: ChassisId) => void;
  onUnlockMetaWeapon: (w: WeaponId) => void;
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  mode,
  saveData,
  hud,
  onClose,
  onNextWave,
  onBuyRunUpgrade,
  onUnlockRunWeapon,
  onHealInRun,
  onBuyMetaUpgrade,
  onUnlockChassis,
  onSelectChassis,
  onUnlockMetaWeapon,
}) => {
  const tr = TRANSLATIONS[saveData.language];
  const [tab, setTab] = useState<'tactical' | 'armory'>(mode === 'run_shop' ? 'tactical' : 'armory');

  const runUpgrades: { key: keyof RunUpgradeLevels; base: number }[] = [
    { key: 'damage', base: 30 },
    { key: 'fireRate', base: 30 },
    { key: 'maxHp', base: 25 },
    { key: 'moveSpeed', base: 25 },
    { key: 'critChance', base: 35 },
    { key: 'magnet', base: 20 },
  ];

  const metaKeys: (keyof MetaUpgradeLevels)[] = ['hullPlating', 'opticalCore', 'servoBoost', 'scrapBonus'];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 md:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0b111e] border border-white/15 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Wrench className="w-5 h-5 text-amber-400" />
            <h2 className="font-display font-bold text-xl text-white">
              {mode === 'run_shop' ? tr.shopTitleRun : tr.shopTitleArmory}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {hud && mode === 'run_shop' && (
              <span className="font-mono-num font-bold text-amber-400">
                {hud.scrap} {tr.scrap}
              </span>
            )}
            <span className="font-mono-num font-bold text-sky-400">
              {saveData.credits.toLocaleString()} {tr.credits}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs when in run shop */}
        {mode === 'run_shop' && (
          <div className="flex items-center gap-2 px-6 pt-3 border-b border-white/10">
            <button
              type="button"
              onClick={() => setTab('tactical')}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === 'tactical'
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tr.tabTactical}
            </button>
            <button
              type="button"
              onClick={() => setTab('armory')}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === 'armory'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tr.tabArmory}
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'tactical' && hud && mode === 'run_shop' ? (
            <>
              {/* Emergency Field Repair */}
              <div className="flex items-center justify-between gap-4 bg-slate-900/75 border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <Heart className="w-5 h-5 text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">{tr.repairKit}</div>
                    <div className="text-xs text-slate-400">
                      {tr.repairDesc} · {hud.hp}/{hud.maxHp}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hud.scrap < 30 || hud.hp >= hud.maxHp}
                  onClick={() => onHealInRun?.(30)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  {tr.repairBtn}
                </button>
              </div>

              {/* Run Stat Upgrades */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">{tr.combatSuitUpgrades}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {runUpgrades.map((u) => {
                    const lvl = hud.upgradeLevels[u.key];
                    const cost = Math.round(u.base * Math.pow(1.38, lvl));
                    const loc = tr.runUpgrades[u.key];
                    return (
                      <div
                        key={u.key}
                        className="flex items-center justify-between gap-3 bg-slate-900/70 border border-white/10 rounded-lg p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{loc.label}</span>
                            <span className="font-mono-num text-xs text-sky-400">Lv.{lvl}</span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{loc.desc}</div>
                        </div>
                        <button
                          type="button"
                          disabled={hud.scrap < cost || lvl >= 8}
                          onClick={() => onBuyRunUpgrade?.(u.key, cost)}
                          className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-mono-num font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {lvl >= 8 ? tr.maxLabel : `${cost} ${tr.scrap}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Field Weapon Requisition */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">{tr.fieldWeaponReq}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(['shotgun', 'railgun', 'plasma'] as WeaponId[]).map((wId) => {
                    const w = WEAPON_CATALOG[wId];
                    const loc = tr.weapons[wId];
                    const owned = hud.unlockedRunWeapons.includes(wId);
                    const cost = Math.round(w.unlockCost * 0.55);
                    return (
                      <div
                        key={wId}
                        className="bg-slate-900/70 border border-white/10 rounded-lg p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{loc.name}</div>
                          <div className="text-xs text-slate-400 mt-1">{loc.desc}</div>
                        </div>
                        <button
                          type="button"
                          disabled={owned || hud.scrap < cost}
                          onClick={() => onUnlockRunWeapon?.(wId, cost)}
                          className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                          {owned ? tr.equippedLoadout : `${tr.unlockScrap} · ${cost} ${tr.scrap}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Permanent Meta Upgrades */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">{tr.permEnhancements}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {metaKeys.map((key) => {
                    const lvl = saveData.metaUpgrades[key];
                    const cost = getMetaUpgradeCost(key, lvl);
                    const loc = tr.metaUpgrades[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 bg-slate-900/70 border border-white/10 rounded-lg p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{loc.label}</span>
                            <span className="font-mono-num text-xs text-sky-400">Lv.{lvl}/6</span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{loc.desc}</div>
                        </div>
                        <button
                          type="button"
                          disabled={lvl >= 6 || saveData.credits < cost}
                          onClick={() => onBuyMetaUpgrade(key)}
                          className="px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-mono-num font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {lvl >= 6 ? tr.maxLabel : `${cost} Cr`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chassis Unlocks */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">{tr.cameramanChassis}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {Object.values(CHASSIS_CATALOG).map((ch) => {
                    const unlocked = saveData.unlockedChassis.includes(ch.id);
                    const selected = saveData.selectedChassis === ch.id;
                    const loc = tr.chassis[ch.id];
                    return (
                      <div
                        key={ch.id}
                        className={`bg-slate-900/70 border rounded-lg p-4 flex flex-col justify-between gap-3 ${
                          selected ? 'border-sky-400' : 'border-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-white">{loc.name}</span>
                            <Shield className="w-4 h-4 text-sky-400" />
                          </div>
                          <div className="text-xs text-amber-400 mt-0.5">{loc.role}</div>
                          <p className="text-xs text-slate-400 mt-2">{loc.desc}</p>
                          <div className="text-[11px] font-mono-num text-slate-300 mt-2">
                            HP {ch.baseHp} · SPD {ch.baseSpeed} · DMG {Math.round(ch.damageMult * 100)}%
                          </div>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectChassis(ch.id)}
                            className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                              selected
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-400'
                                : 'bg-slate-800 hover:bg-slate-700 text-white'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                            <span>{selected ? tr.activeChassisBtn : tr.selectChassisBtn}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={saveData.credits < ch.unlockCost}
                            onClick={() => onUnlockChassis(ch.id)}
                            className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>
                              {tr.unlockCredits} · {ch.unlockCost} Cr
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Permanent Starting Weapon Unlocks */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">{tr.startingArsenal}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(['shotgun', 'railgun', 'plasma'] as WeaponId[]).map((wId) => {
                    const w = WEAPON_CATALOG[wId];
                    const loc = tr.weapons[wId];
                    const unlocked = saveData.unlockedWeapons.includes(wId);
                    return (
                      <div
                        key={wId}
                        className="bg-slate-900/70 border border-white/10 rounded-lg p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-white">{loc.name}</span>
                            <Zap className="w-3.5 h-3.5 text-sky-400" />
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{loc.desc}</p>
                        </div>
                        <button
                          type="button"
                          disabled={unlocked || saveData.credits < w.unlockCost}
                          onClick={() => onUnlockMetaWeapon(wId)}
                          className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                          {unlocked ? tr.alwaysUnlocked : `${tr.unlockPermCredits} · ${w.unlockCost} Cr`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-[#090d17]">
          {mode === 'run_shop' ? (
            <button
              type="button"
              onClick={onNextWave}
              className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <span>
                {tr.launchWave} {(hud?.wave ?? 1) + 1}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              {tr.done}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
