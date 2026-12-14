import React, { useState } from 'react';
import { ALL_CHARACTERS, AbilityCardDef, LevelUpCardDef } from '../data/cards';
import { PlayerState } from '../types/game';
import { TokenIcon } from './TokenIcon';
import { RotateCw, Plus, Minus, ArrowUpCircle } from 'lucide-react';

interface AbilityPanelProps {
  player: PlayerState;
  prettyPenance: boolean;
  onPlacePenance: (abilityNum: 1 | 2 | 3 | 4 | null) => void;
  onFlipPenance: () => void;
  onAdjustAbilityToken: (abilityNum: 1 | 2 | 3 | 4, delta: 1 | -1) => void;
  onSetUpgrade: (level: 2 | 3, side: 'none' | 'sideA' | 'sideB') => void;
}

export const AbilityPanel: React.FC<AbilityPanelProps> = ({
  player,
  prettyPenance,
  onPlacePenance,
  onFlipPenance,
  onAdjustAbilityToken,
  onSetUpgrade,
}) => {
  const charDef = ALL_CHARACTERS.find((c) => c.id === player.characterId) ?? ALL_CHARACTERS[0];
  const [expandedAbility, setExpandedAbility] = useState<AbilityCardDef | null>(null);

  const lvl2Def = charDef.upgrades.find((u) => u.level === 2)!;
  const lvl3Def = charDef.upgrades.find((u) => u.level === 3)!;

  const renderAbilityCard = (ab: AbilityCardDef) => {
    const hasPenance = player.penanceOnAbility === ab.number;
    const pmCount = player.abilityPlusMinusTokens[ab.number] ?? 0;

    // Check active upgrade bonus text for this ability
    const activeUpgradeDef = ab.upgradeLevel === 2 ? lvl2Def : lvl3Def;
    const activeUpgradeChoice = ab.upgradeLevel === 2 ? player.lvl2Upgrade : player.lvl3Upgrade;
    let upgradeText: string | null = null;
    if (activeUpgradeChoice !== 'none') {
      const side = activeUpgradeChoice === 'sideA' ? activeUpgradeDef.sideA : activeUpgradeDef.sideB;
      upgradeText = ab.number === side.ability1Num ? side.ability1Text : side.ability2Text;
    }

    return (
      <div
        key={ab.id}
        className={`parchment-card relative flex flex-col justify-between rounded-lg border p-2 transition-shadow ${
          hasPenance
            ? 'border-red-800 ring-2 ring-red-700/70 shadow-md'
            : 'border-[#b9a37d] shadow-sm'
        }`}
      >
        {/* Header Row */}
        <div className="flex items-start justify-between gap-1.5 border-b border-[#cbb794] pb-1">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#6b4423] text-[10px] font-bold text-[#f7eedc] font-mono-num">
                {ab.number}
              </span>
              <button
                type="button"
                onClick={() => setExpandedAbility(ab)}
                className="truncate text-left text-[11px] font-bold uppercase tracking-tight text-[#2b1a10] hover:underline"
                title="Click to zoom ability text"
              >
                {ab.name}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {prettyPenance ? (
              <div className="flex items-center gap-0.5 rounded bg-[#dfd0b3] px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => onAdjustAbilityToken(ab.number, -1)}
                  className="rounded p-0.5 text-[#3b2616] hover:bg-[#cbb794]"
                  title="Remove +-1 token"
                >
                  <Minus className="h-2.5 w-2.5" />
                </button>
                <span className="flex items-center gap-0.5 text-[10px] font-bold font-mono-num text-[#2b1a10]">
                  <TokenIcon type="plus1" size={13} />
                  {pmCount}
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustAbilityToken(ab.number, 1)}
                  className="rounded p-0.5 text-[#3b2616] hover:bg-[#cbb794]"
                  title="Place +-1 token"
                >
                  <Plus className="h-2.5 w-2.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onPlacePenance(hasPenance ? null : ab.number)}
                className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap ${
                  hasPenance
                    ? 'bg-red-900 text-amber-50'
                    : 'bg-[#dfd0b3] text-[#47301d] hover:bg-[#ceb993]'
                }`}
                title={hasPenance ? 'Return Penance token to character' : 'Place Penance token on this ability'}
              >
                {hasPenance ? (
                  <>
                    <TokenIcon
                      type={player.penanceFlipped ? 'penance_back' : 'penance_front'}
                      size={14}
                    />
                    <span>Penance</span>
                  </>
                ) : (
                  <span>Use</span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Tiers Table (Pure Text) */}
        <div className="my-1 space-y-0.5">
          {ab.tiers.map((tier, idx) => (
            <div
              key={idx}
              className="flex items-baseline justify-between gap-2 text-[10.5px] leading-tight"
            >
              <span className="font-bold text-[#3d291a] shrink-0">{tier.requirement}</span>
              <span className="flex-1 border-b border-dotted border-[#b39c76]" />
              <span className="font-semibold text-[#6a1f16] text-right">{tier.effect}</span>
            </div>
          ))}
        </div>

        {/* Special + Active Upgrade Text */}
        {(ab.special || upgradeText) && (
          <div className="mt-auto border-t border-[#cbb794] pt-1 space-y-0.5">
            {ab.special && (
              <p className="text-[10px] leading-snug text-[#2f2014]">{ab.special}</p>
            )}
            {upgradeText && (
              <p className="rounded bg-[#dfd1b5] px-1.5 py-0.5 text-[10px] font-medium leading-snug text-[#4b2312]">
                <span className="font-bold uppercase text-[9px] text-[#8a3319]">
                  Lvl {ab.upgradeLevel}:{' '}
                </span>
                {upgradeText}
              </p>
            )}
          </div>
        )}

        {/* Quick Flip Penance if on this card */}
        {hasPenance && !prettyPenance && (
          <button
            type="button"
            onClick={onFlipPenance}
            className="mt-1 flex items-center justify-center gap-1 rounded bg-red-950/90 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-100 hover:bg-red-900"
            title="Flip Penance Token (Front / Shred 2 Take 1)"
          >
            <RotateCw className="h-2.5 w-2.5" />
            <span>{player.penanceFlipped ? 'Shred 2 · Take 1 💥' : 'Flip Penance'}</span>
          </button>
        )}
      </div>
    );
  };

  const renderUpgradeToggle = (upgradeDef: LevelUpCardDef) => {
    const current = upgradeDef.level === 2 ? player.lvl2Upgrade : player.lvl3Upgrade;
    const nums = upgradeDef.level === 2 ? '1 & 2' : '3 & 4';
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border border-[#3d3025] bg-[#1e1814] px-2 py-1">
        <div className="flex items-center gap-1 text-[11px] font-medium text-[#d6c5ab] whitespace-nowrap">
          <ArrowUpCircle className="h-3.5 w-3.5 text-amber-500" />
          <span>Lvl {upgradeDef.level} ({nums})</span>
        </div>
        <div className="flex items-center gap-0.5 rounded bg-[#14100d] p-0.5">
          {(['none', 'sideA', 'sideB'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetUpgrade(upgradeDef.level, mode)}
              className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap ${
                current === mode
                  ? 'bg-amber-700 text-amber-50'
                  : 'text-[#a39075] hover:text-[#efe4cd]'
              }`}
            >
              {mode === 'none' ? 'Off' : mode === 'sideA' ? 'Side A' : 'Side B'}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col gap-1.5">
      {/* 4 Text-Only Ability Cards Grid */}
      <div className="grid flex-1 grid-cols-2 lg:grid-cols-4 gap-1.5 overflow-y-auto pr-0.5">
        {charDef.abilities.map(renderAbilityCard)}
      </div>

      {/* Level 2 & Level 3 Upgrade Controls */}
      <div className="grid grid-cols-2 gap-1.5 shrink-0">
        {renderUpgradeToggle(lvl2Def)}
        {renderUpgradeToggle(lvl3Def)}
      </div>

      {/* Expanded Text Ability Modal */}
      {expandedAbility && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setExpandedAbility(null)}
        >
          <div
            className="parchment-card w-full max-w-md rounded-xl border-2 border-[#a88b5b] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#b9a37d] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#6b4423] text-sm font-bold text-[#f7eedc] font-mono-num">
                  {expandedAbility.number}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#2b1a10]">
                    {expandedAbility.name}
                  </h3>
                  <p className="text-xs text-[#6e5034]">
                    {charDef.name} · Upgrade at Lvl {expandedAbility.upgradeLevel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpandedAbility(null)}
                className="rounded-lg bg-[#dfd0b3] px-3 py-1.5 text-xs font-semibold text-[#2b1a10] hover:bg-[#ceb993]"
              >
                Close
              </button>
            </div>
            <div className="my-4 space-y-2.5">
              {expandedAbility.tiers.map((t, i) => (
                <div key={i} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-bold text-[#3d291a]">{t.requirement}</span>
                  <span className="flex-1 border-b border-dotted border-[#a68c64]" />
                  <span className="font-bold text-[#7c1d13]">{t.effect}</span>
                </div>
              ))}
            </div>
            {expandedAbility.special && (
              <div className="border-t border-[#b9a37d] pt-3 text-sm leading-relaxed text-[#2f2014]">
                {expandedAbility.special}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
