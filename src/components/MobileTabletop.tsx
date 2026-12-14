import React, { useState } from 'react';
import {
  ALL_CHARACTERS,
  ALL_GATE_BOSSES,
  ALL_MINIONS,
  AbilityCardDef,
  LevelUpCardDef,
  MINION_BACK_IMAGE,
  SOUL_BACK_IMAGE,
  TokenType,
} from '../data/cards';
import { CardInstance, GameState, InspectTarget, Phase } from '../types/game';
import {
  formatValueLabel,
  getActiveGateIndex,
  getEffectiveSuit,
  getEffectiveValue,
  getSoulDef,
} from '../utils/gameFactory';
import { PileKind } from './Modals';
import { TokenIcon } from './TokenIcon';
import {
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUpCircle,
  BookOpen,
  Check,
  CheckSquare,
  ChevronRight,
  Eye,
  Globe,
  Layers,
  Menu,
  Minus,
  Monitor,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  ScrollText,
  Send,
  Shuffle,
  Square,
  Swords,
  Trash2,
  Trophy,
  Undo2,
  User,
  X,
  ZoomIn,
} from 'lucide-react';

export interface MobileTabletopProps {
  state: GameState;
  viewedPlayerIndex: 0 | 1;
  undoCount: number;
  roomCode: string | null;
  onToggleLayoutMode: () => void;
  onUndo: () => void;
  onOpenSave: () => void;
  onOpenRules: () => void;
  onOpenLog: () => void;
  onOpenOnline: () => void;
  onOpenSetup: () => void;
  onSetPhase: (phase: Phase) => void;
  onAdvancePhaseOrTurn: () => void;
  onSelectViewedPlayer: (idx: 0 | 1) => void;
  onSetActivePlayer: (idx: 0 | 1) => void;
  onInspect: (target: InspectTarget) => void;
  onOpenPile: (pile: PileKind) => void;
  // Gate & Boss
  onFlipGateBoss: (gateUid: string) => void;
  onAdjustBossDamage: (gateUid: string, delta: number) => void;
  onToggleBossToken: (gateUid: string, token: TokenType, action: 'add' | 'remove', idx?: number) => void;
  onAdvanceGate: (gateUid: string) => void;
  onMoveGateCard: (gateUid: string, cardUid: string, to: 'discardPile' | 'lostPile' | 'hand' | 'river') => void;
  // Minions
  onRevealMinion: () => void;
  onShuffleMinionDeck: () => void;
  onAdjustMinionDamage: (enemyUid: string, delta: number) => void;
  onDefeatMinion: (enemyUid: string) => void;
  onReturnMinionToDeck: (enemyUid: string, position: 'top' | 'second' | 'shuffle') => void;
  onAdjustMinionToken: (enemyUid: string, token: TokenType, action: 'add' | 'remove', idx?: number, fromPlayer?: boolean) => void;
  // Soul Deck & Piles
  onDealToRiver: (count: number) => void;
  onDrawToHand: (count: number) => void;
  onRevealSoulCards: (count: number) => void;
  onShredSoulCards: (count: number) => void;
  onShuffleSoulDeck: () => void;
  onReshuffleDiscardIntoDeck: () => void;
  onRecycleLost: (count: number) => void;
  // River
  onToggleRiverSelect: (cardUid: string) => void;
  onClearRiverSelection: () => void;
  onResolveRiverUsedAndLost: () => void;
  onApplyTokenToRiverCard: (cardUid: string, token: TokenType, fromPlayerStash: boolean) => void;
  onRemoveTokenFromRiverCard: (cardUid: string, tokenIdx: number, returnToPlayer: boolean) => void;
  onMoveRiverCard: (
    cardUid: string,
    to: 'discardPile' | 'lostPile' | 'hand' | 'bank' | 'gate' | 'soulDeckTop' | 'soulDeckBottom'
  ) => void;
  onSwapRiverWithDeckTop: (cardUid: string) => void;
  // Player
  onFlipCharacterSide: (playerIdx: 0 | 1) => void;
  onAdjustPlayerDamage: (playerIdx: 0 | 1, delta: number) => void;
  onClearPlayerDamage: (playerIdx: 0 | 1) => void;
  onAdjustPlayerToken: (playerIdx: 0 | 1, token: TokenType, delta: number) => void;
  onGiveTokenToTeammate: (fromIdx: 0 | 1, token: TokenType) => void;
  onPlacePenance: (playerIdx: 0 | 1, abilityNum: 1 | 2 | 3 | 4 | null) => void;
  onFlipPenance: (playerIdx: 0 | 1) => void;
  onAdjustAbilityToken: (playerIdx: 0 | 1, abilityNum: 1 | 2 | 3 | 4, delta: 1 | -1) => void;
  onSetUpgrade: (playerIdx: 0 | 1, level: 2 | 3, side: 'none' | 'sideA' | 'sideB') => void;
  onMoveHandCard: (
    playerIdx: 0 | 1,
    cardUid: string,
    to: 'river' | 'discardPile' | 'lostPile' | 'gate' | 'bank' | 'soulDeckTop'
  ) => void;
  onMoveBankCard: (
    playerIdx: 0 | 1,
    cardUid: string,
    to: 'hand' | 'gate' | 'discardPile' | 'lostPile' | 'river'
  ) => void;
  onDiscardEntireBank: (playerIdx: 0 | 1) => void;
}

type MobileTab = 'river' | 'foes' | 'hero' | 'abilities';
type ActiveCardSheet =
  | { zone: 'river'; cardUid: string }
  | { zone: 'hand'; cardUid: string }
  | { zone: 'bank'; cardUid: string };

const PHASES: { id: Phase; short: string; label: string }[] = [
  { id: 'deal', short: 'Deal', label: '1. Deal' },
  { id: 'enemy', short: 'Enemy', label: '2. Enemy' },
  { id: 'character', short: 'Char', label: '3. Char' },
  { id: 'cleanup', short: 'Clean', label: '4. Clean' },
];

const TOKEN_TYPES: TokenType[] = ['diamond', 'heart', 'club', 'spade', 'plus1', 'minus1'];

const SUIT_GLYPHS: Record<string, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const MobileTabletop: React.FC<MobileTabletopProps> = ({
  state,
  viewedPlayerIndex,
  undoCount,
  roomCode,
  onToggleLayoutMode,
  onUndo,
  onOpenSave,
  onOpenRules,
  onOpenLog,
  onOpenOnline,
  onOpenSetup,
  onSetPhase,
  onAdvancePhaseOrTurn,
  onSelectViewedPlayer,
  onSetActivePlayer,
  onInspect,
  onOpenPile,
  onFlipGateBoss,
  onAdjustBossDamage,
  onToggleBossToken,
  onAdvanceGate,
  onMoveGateCard,
  onRevealMinion,
  onShuffleMinionDeck,
  onAdjustMinionDamage,
  onDefeatMinion,
  onReturnMinionToDeck,
  onAdjustMinionToken,
  onDealToRiver,
  onDrawToHand,
  onRevealSoulCards,
  onShredSoulCards,
  onShuffleSoulDeck,
  onReshuffleDiscardIntoDeck,
  onRecycleLost,
  onToggleRiverSelect,
  onClearRiverSelection,
  onResolveRiverUsedAndLost,
  onApplyTokenToRiverCard,
  onRemoveTokenFromRiverCard,
  onMoveRiverCard,
  onSwapRiverWithDeckTop,
  onFlipCharacterSide,
  onAdjustPlayerDamage,
  onClearPlayerDamage,
  onAdjustPlayerToken,
  onGiveTokenToTeammate,
  onPlacePenance,
  onFlipPenance,
  onAdjustAbilityToken,
  onSetUpgrade,
  onMoveHandCard,
  onMoveBankCard,
  onDiscardEntireBank,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>('river');
  const [cardSheet, setCardSheet] = useState<ActiveCardSheet | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tokenSourcePlayer, setTokenSourcePlayer] = useState(true);
  const [tokenTransferMode, setTokenTransferMode] = useState(false);
  const [bossTokenPicker, setBossTokenPicker] = useState(false);
  const [minionTokenPickerUid, setMinionTokenPickerUid] = useState<string | null>(null);
  const [gateCardsExpanded, setGateCardsExpanded] = useState(false);

  const player = state.players[viewedPlayerIndex] ?? state.players[0];
  const pIdx = player.playerIndex;
  const charDef = ALL_CHARACTERS.find((c) => c.id === player.characterId) ?? ALL_CHARACTERS[0];
  const remainingHp = Math.max(0, charDef.maxHp - player.damage);

  const activeGateIdx = getActiveGateIndex(state.gateStack);
  const activeGate = state.gateStack[activeGateIdx];
  const gateDef = ALL_GATE_BOSSES.find((g) => g.id === activeGate.gateBossId)!;
  const allGatesCleared = state.gateStack.every((g) => g.defeated);

  const topDiscard = state.discardPile[0];
  const topLost = state.lostPile[0];
  const topMinionDiscard = state.minionDiscard[0];

  const currentPhaseShort = PHASES.find((p) => p.id === state.phase)?.short ?? state.phase;
  const markedRiverCount = state.river.filter((c) => c.selected).length;

  // Resolve card for active bottom sheet
  const sheetCard: CardInstance | undefined = cardSheet
    ? cardSheet.zone === 'river'
      ? state.river.find((c) => c.uid === cardSheet.cardUid)
      : cardSheet.zone === 'hand'
      ? player.hand.find((c) => c.uid === cardSheet.cardUid)
      : player.bank.find((c) => c.uid === cardSheet.cardUid)
    : undefined;

  const renderSuitBadge = (card: CardInstance) => {
    if (card.tokens.length === 0) return null;
    const effVal = getEffectiveValue(card);
    const effSuit = getEffectiveSuit(card);
    return (
      <span className="rounded bg-black/90 px-2 py-0.5 font-mono-num text-xs font-bold text-amber-300 shadow">
        {formatValueLabel(effVal)} {SUIT_GLYPHS[effSuit]}
      </span>
    );
  };

  const renderMobileAbilityCard = (ab: AbilityCardDef) => {
    const hasPenance = player.penanceOnAbility === ab.number;
    const pmCount = player.abilityPlusMinusTokens[ab.number] ?? 0;

    const lvl2Def = charDef.upgrades.find((u) => u.level === 2)!;
    const lvl3Def = charDef.upgrades.find((u) => u.level === 3)!;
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
        className={`parchment-card rounded-xl border p-3.5 transition-shadow ${
          hasPenance
            ? 'border-red-800 ring-2 ring-red-700/70 shadow-md'
            : 'border-[#b9a37d] shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#cbb794] pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6b4423] text-sm font-bold text-[#f7eedc] font-mono-num">
              {ab.number}
            </span>
            <h3 className="font-display text-base font-bold uppercase tracking-tight text-[#2b1a10] truncate">
              {ab.name}
            </h3>
          </div>

          {state.variants.prettyPenance ? (
            <div className="flex items-center gap-1 rounded-lg bg-[#dfd0b3] p-1 shrink-0">
              <button
                type="button"
                onClick={() => onAdjustAbilityToken(pIdx, ab.number, -1)}
                className="flex h-10 w-10 items-center justify-center rounded-md bg-[#cbb794]/60 text-[#2b1a10] active:scale-95"
                title="Remove +-1 token"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="flex min-w-[40px] items-center justify-center gap-1 font-mono-num text-sm font-bold text-[#2b1a10]">
                <TokenIcon type="plus1" size={18} />
                {pmCount}
              </span>
              <button
                type="button"
                onClick={() => onAdjustAbilityToken(pIdx, ab.number, 1)}
                className="flex h-10 w-10 items-center justify-center rounded-md bg-[#cbb794]/60 text-[#2b1a10] active:scale-95"
                title="Place +-1 token"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onPlacePenance(pIdx, hasPenance ? null : ab.number)}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 active:scale-95 ${
                hasPenance
                  ? 'bg-red-900 text-amber-50'
                  : 'bg-[#dfd0b3] text-[#3d291a] hover:bg-[#ceb993]'
              }`}
            >
              {hasPenance ? (
                <>
                  <TokenIcon
                    type={player.penanceFlipped ? 'penance_back' : 'penance_front'}
                    size={18}
                  />
                  <span>Penance</span>
                </>
              ) : (
                <span>Use Ability</span>
              )}
            </button>
          )}
        </div>

        {/* Tiers */}
        <div className="my-2.5 space-y-2">
          {ab.tiers.map((tier, idx) => (
            <div key={idx} className="flex items-baseline justify-between gap-2 text-sm leading-snug">
              <span className="font-bold text-[#3d291a] shrink-0">{tier.requirement}</span>
              <span className="flex-1 border-b border-dotted border-[#b39c76]" />
              <span className="font-bold text-[#6a1f16] text-right">{tier.effect}</span>
            </div>
          ))}
        </div>

        {/* Special + Upgrade */}
        {(ab.special || upgradeText) && (
          <div className="border-t border-[#cbb794] pt-2 space-y-1.5">
            {ab.special && (
              <p className="text-xs leading-relaxed text-[#2f2014]">{ab.special}</p>
            )}
            {upgradeText && (
              <p className="rounded-lg bg-[#dfd1b5] px-2.5 py-2 text-xs font-medium leading-relaxed text-[#4b2312]">
                <span className="font-bold uppercase text-[11px] text-[#8a3319]">
                  Lvl {ab.upgradeLevel}:{' '}
                </span>
                {upgradeText}
              </p>
            )}
          </div>
        )}

        {hasPenance && !state.variants.prettyPenance && (
          <button
            type="button"
            onClick={() => onFlipPenance(pIdx)}
            className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-red-950/90 px-3 text-xs font-semibold text-amber-100 active:scale-[0.99]"
          >
            <RotateCw className="h-4 w-4" />
            <span>{player.penanceFlipped ? 'Shred 2 · Take 1 💥 (Tap to Flip)' : 'Flip Penance Token'}</span>
          </button>
        )}
      </div>
    );
  };

  const renderMobileUpgrade = (upgradeDef: LevelUpCardDef) => {
    const current = upgradeDef.level === 2 ? player.lvl2Upgrade : player.lvl3Upgrade;
    const nums = upgradeDef.level === 2 ? '1 & 2' : '3 & 4';
    return (
      <div className="rounded-xl border border-[#3d3025] bg-[#1e1814] p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e6d8c3]">
          <ArrowUpCircle className="h-4 w-4 text-amber-500" />
          <span>Level {upgradeDef.level} Upgrade (Abilities {nums})</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#14100d] p-1">
          {(['none', 'sideA', 'sideB'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetUpgrade(pIdx, upgradeDef.level, mode)}
              className={`min-h-[44px] rounded-md text-xs font-bold transition-colors ${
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
    <div className="table-surface flex h-[100dvh] w-full max-w-full flex-col overflow-hidden select-none">
      {/* STICKY MOBILE TOP BAR (48px — stays well inside 15% mobile sticky cap) */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#3a2e23] bg-[#14100d]/95 px-3 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-sm font-extrabold tracking-wide text-amber-200 whitespace-nowrap">
            DRAWING DEAD
          </span>
          <span className="text-[#6d5c48]" aria-hidden="true">·</span>
          <span className="font-mono-num text-xs font-semibold text-[#cbbba2] truncate">
            T{state.turnNumber} · {currentPhaseShort}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={undoCount === 0}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#221b16] text-[#e6d8c3] disabled:opacity-35 active:scale-95"
            title="Undo last action"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleLayoutMode}
            className="flex h-9 items-center gap-1 rounded-lg border border-[#3e3125] bg-[#221b16] px-2.5 text-xs font-semibold text-amber-200 active:scale-95 whitespace-nowrap"
            title="Switch to Original Tabletop Mode"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Original</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-9 items-center gap-1 rounded-lg bg-[#2b211a] px-2.5 text-xs font-semibold text-[#f3ece0] active:scale-95 whitespace-nowrap"
            title="Open Table Menu"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* MAIN SCROLLABLE CONTENT */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-3">
        {/* ================= TAB 1: RIVER & DECK ================= */}
        {activeTab === 'river' && (
          <div className="space-y-3 pb-4">
            {/* Phase & Turn Tracker */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-xs font-bold text-[#e6d8c3]">
                  Turn {state.turnNumber}
                  {state.playerCount === 2 ? ` · P${state.activePlayerIndex + 1} Active` : ''}
                </span>
                <button
                  type="button"
                  onClick={onAdvancePhaseOrTurn}
                  className="flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-700 px-3 text-xs font-bold text-white active:scale-95"
                >
                  <span>{state.phase === 'cleanup' ? 'Next Turn' : 'Next Phase'}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#120e0c] p-1">
                {PHASES.map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => onSetPhase(ph.id)}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      state.phase === ph.id
                        ? 'bg-amber-700 text-white'
                        : 'text-[#b5a389] hover:text-[#f3ece0]'
                    }`}
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Soul Deck Quick Controls */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={SOUL_BACK_IMAGE}
                  alt="Soul Deck"
                  referrerPolicy="no-referrer"
                  onClick={() => onDrawToHand(1)}
                  className="h-24 w-auto shrink-0 cursor-pointer rounded-lg border border-[#3d3025] object-contain shadow"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#f3ece0]">
                      Soul Deck
                    </span>
                    <span className="font-mono-num text-sm font-bold text-amber-300">
                      {state.soulDeck.length} cards
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDealToRiver(6)}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-amber-700 text-sm font-bold text-white shadow active:scale-[0.98]"
                  >
                    Deal 6 to River
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => onDrawToHand(3)}
                  className="min-h-[44px] rounded-xl bg-[#2e241d] text-[#f3ece0] active:scale-95"
                >
                  Draw 3
                </button>
                <button
                  type="button"
                  onClick={() => onDrawToHand(1)}
                  className="min-h-[44px] rounded-xl bg-[#2e241d] text-[#f3ece0] active:scale-95"
                >
                  Draw 1
                </button>
                <button
                  type="button"
                  onClick={() => onDealToRiver(1)}
                  className="min-h-[44px] rounded-xl bg-[#2e241d] text-[#f3ece0] active:scale-95"
                >
                  +1 River
                </button>
                <button
                  type="button"
                  onClick={() => onRevealSoulCards(1)}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#2e241d] text-amber-200 active:scale-95"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Reveal 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRevealSoulCards(2)}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#2e241d] text-amber-200 active:scale-95"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Reveal 2</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRevealSoulCards(4)}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#2e241d] text-amber-200 active:scale-95"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Reveal 4</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShredSoulCards(1)}
                  className="min-h-[44px] rounded-xl bg-red-950/90 text-red-200 active:scale-95"
                >
                  Shred 1
                </button>
                <button
                  type="button"
                  onClick={onShuffleSoulDeck}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#251d17] text-[#e6d8c3] active:scale-95"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPile('soulDeck')}
                  className="min-h-[44px] rounded-xl bg-[#251d17] text-[#cbbba2] active:scale-95"
                >
                  Browse
                </button>
              </div>
            </section>

            {/* THE RIVER */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold tracking-wide text-amber-300">
                    THE RIVER ({state.river.length})
                  </h2>
                  <p className="text-xs text-[#a8957a]">
                    Tap a card to edit tokens or move it.
                  </p>
                </div>
                {markedRiverCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearRiverSelection}
                    className="min-h-[40px] rounded-lg bg-[#2b221b] px-3 text-xs font-semibold text-[#cbbba2]"
                  >
                    Clear ({markedRiverCount})
                  </button>
                )}
              </div>

              {markedRiverCount > 0 && (
                <button
                  type="button"
                  onClick={onResolveRiverUsedAndLost}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-800 px-4 text-sm font-bold text-white shadow active:scale-[0.98]"
                >
                  Used ({markedRiverCount}) → Discard · Rest → Lost
                </button>
              )}

              {state.river.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#342920] bg-[#14100d] py-8 px-4 text-center text-sm text-[#8c7a62]">
                  River is empty — tap "Deal 6 to River" above to begin the Deal Phase.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {state.river.map((card) => {
                    const def = getSoulDef(card.cardId);
                    return (
                      <div
                        key={card.uid}
                        className={`flex flex-col gap-2 rounded-xl border p-2 transition-all ${
                          card.selected
                            ? 'border-emerald-500 bg-emerald-950/25 shadow-lg'
                            : 'border-[#342920] bg-[#14100d]'
                        }`}
                      >
                        <div
                          onClick={() => setCardSheet({ zone: 'river', cardUid: card.uid })}
                          className="relative cursor-pointer overflow-hidden rounded-lg"
                        >
                          <img
                            src={def.image}
                            alt={`${def.rank} of ${def.suit}`}
                            referrerPolicy="no-referrer"
                            className="w-full rounded-lg object-cover shadow"
                          />
                          {card.tokens.length > 0 && (
                            <div className="absolute right-1.5 top-1.5">{renderSuitBadge(card)}</div>
                          )}
                          {card.tokens.length > 0 && (
                            <div className="absolute inset-x-1.5 bottom-1.5 flex flex-wrap justify-center gap-1 rounded-md bg-black/80 p-1">
                              {card.tokens.map((tk, idx) => (
                                <TokenIcon key={idx} type={tk} size={20} />
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleRiverSelect(card.uid)}
                            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg text-xs font-bold transition-colors ${
                              card.selected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#2b221b] text-[#e6d8c3]'
                            }`}
                          >
                            {card.selected ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                            <span>{card.selected ? 'Used' : 'Mark'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardSheet({ zone: 'river', cardUid: card.uid })}
                            className="flex min-h-[44px] items-center justify-center rounded-lg bg-amber-800/80 text-xs font-bold text-amber-50 active:scale-95"
                          >
                            Actions
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* DISCARD & LOST PILES */}
            <section className="grid grid-cols-2 gap-3">
              {/* Discard */}
              <div className="flex flex-col justify-between gap-2 rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#e6d8c3]">
                  <span>Discard</span>
                  <span className="font-mono-num text-emerald-300">{state.discardPile.length}</span>
                </div>
                <div
                  onClick={() => onOpenPile('discardPile')}
                  className="flex h-36 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#3d3025] bg-[#120e0c]"
                >
                  {topDiscard ? (
                    <img
                      src={getSoulDef(topDiscard.cardId).image}
                      alt="Top Discard"
                      referrerPolicy="no-referrer"
                      className="h-full w-auto object-contain"
                    />
                  ) : (
                    <span className="text-xs text-[#6d5c48]">Empty</span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={onReshuffleDiscardIntoDeck}
                    disabled={state.discardPile.length === 0}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2e241d] text-[#f3ece0] disabled:opacity-40"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Shuffle to Deck</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPile('discardPile')}
                    className="min-h-[44px] rounded-xl bg-[#251d17] text-[#cbbba2]"
                  >
                    Browse Discard
                  </button>
                </div>
              </div>

              {/* Lost Pile */}
              <div className="flex flex-col justify-between gap-2 rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#e6d8c3]">
                  <span>Lost Pile</span>
                  <span className="font-mono-num text-red-400">{state.lostPile.length}</span>
                </div>
                <div
                  onClick={() => onOpenPile('lostPile')}
                  className="flex h-36 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-red-950/70 bg-[#120e0c]"
                >
                  {topLost ? (
                    <img
                      src={getSoulDef(topLost.cardId).image}
                      alt="Top Lost"
                      referrerPolicy="no-referrer"
                      className="h-full w-auto object-contain"
                    />
                  ) : (
                    <span className="text-xs text-[#6d5c48]">Empty</span>
                  )}
                </div>
                <div className="space-y-1.5 text-xs font-bold">
                  <div className="grid grid-cols-3 gap-1">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onRecycleLost(n)}
                        disabled={state.lostPile.length === 0}
                        className="min-h-[44px] rounded-xl bg-emerald-950/90 text-emerald-200 disabled:opacity-40"
                        title={`Recycle ${n} to Discard`}
                      >
                        Rec {n}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPile('lostPile')}
                    className="min-h-[44px] w-full rounded-xl bg-[#251d17] text-[#cbbba2]"
                  >
                    Browse / Pick
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 2: GATE & FOES ================= */}
        {activeTab === 'foes' && (
          <div className="space-y-3 pb-4">
            {/* ACTIVE GATE / BOSS */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-amber-300">
                    {allGatesCleared
                      ? 'ALL GATES CLEARED'
                      : activeGate.flippedToBoss
                      ? `BOSS ${activeGateIdx + 1}/3 · ${gateDef.bossName}`
                      : `GATE ${activeGateIdx + 1}/3 · ${gateDef.gateName}`}
                  </div>
                  <div className="text-xs text-[#b5a389]">
                    Minion Req:{' '}
                    <strong className="font-mono-num text-[#f3ece0]">{gateDef.minionReq}</strong>
                    {activeGate.flippedToBoss && (
                      <>
                        {' · '}Boss HP:{' '}
                        <strong className="font-mono-num text-red-300">
                          {activeGate.damage}/{gateDef.bossHp}
                        </strong>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'gateBoss',
                      gateBossId: activeGate.gateBossId,
                      flippedToBoss: activeGate.flippedToBoss,
                      gateUid: activeGate.uid,
                    })
                  }
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2b221b] text-[#f3ece0]"
                  title="Zoom Gate/Boss"
                >
                  <ZoomIn className="h-5 w-5" />
                </button>
              </div>

              {/* Full-width legible landscape card */}
              <div className="relative overflow-hidden rounded-xl bg-[#120e0c]">
                <img
                  src={activeGate.flippedToBoss ? gateDef.bossImage : gateDef.gateImage}
                  alt={activeGate.flippedToBoss ? gateDef.bossName : gateDef.gateName}
                  referrerPolicy="no-referrer"
                  onClick={() =>
                    onInspect({
                      type: 'gateBoss',
                      gateBossId: activeGate.gateBossId,
                      flippedToBoss: activeGate.flippedToBoss,
                      gateUid: activeGate.uid,
                    })
                  }
                  className="w-full cursor-pointer rounded-xl object-contain"
                />

                {activeGate.flippedToBoss && (
                  <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-lg bg-black/85 px-2.5 py-1 text-xs font-bold text-white shadow">
                    <TokenIcon type={activeGate.damage >= 3 ? 'dmg3' : 'dmg1'} size={18} />
                    <span className="font-mono-num">
                      {activeGate.damage} / {gateDef.bossHp}
                    </span>
                  </div>
                )}

                {activeGate.tokens.length > 0 && (
                  <div className="absolute right-2 bottom-2 flex flex-wrap gap-1 rounded-lg bg-black/85 p-1.5">
                    {activeGate.tokens.map((t, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onToggleBossToken(activeGate.uid, t, 'remove', i)}
                        className="p-0.5"
                        title="Tap to remove token"
                      >
                        <TokenIcon type={t} size={24} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!activeGate.flippedToBoss && (
                <div className="rounded-xl bg-[#120e0c] px-3 py-2 text-xs text-[#cbbba2]">
                  Unlock Req: <strong className="text-[#f3ece0]">{gateDef.unlockRequirement}</strong>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onFlipGateBoss(activeGate.uid)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-800 text-xs font-bold text-amber-50 active:scale-95"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>{activeGate.flippedToBoss ? 'Flip to Gate' : 'Flip to Boss'}</span>
                </button>

                {activeGate.cardsOnGate.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setGateCardsExpanded((v) => !v)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2b221b] text-xs font-bold text-amber-200"
                  >
                    <Layers className="h-4 w-4" />
                    <span>
                      {gateCardsExpanded ? 'Hide' : 'Manage'} ({activeGate.cardsOnGate.length})
                    </span>
                  </button>
                ) : (
                  <div className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#2f251d] text-xs text-[#8c7a62]">
                    0 Cards on Gate
                  </div>
                )}
              </div>

              {activeGate.flippedToBoss && (
                <div className="space-y-2 border-t border-[#2f251d] pt-2.5">
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => onAdjustBossDamage(activeGate.uid, -1)}
                      className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#e6d8c3]"
                    >
                      -1 DMG
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustBossDamage(activeGate.uid, 1)}
                      className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-red-900/90 text-red-100"
                    >
                      <TokenIcon type="dmg1" size={16} />
                      <span>+1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustBossDamage(activeGate.uid, 3)}
                      className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-red-900/90 text-red-100"
                    >
                      <TokenIcon type="dmg3" size={16} />
                      <span>+3</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBossTokenPicker((v) => !v)}
                      className="min-h-[44px] rounded-xl bg-[#2b221b] text-amber-300"
                    >
                      + Token
                    </button>
                  </div>

                  {bossTokenPicker && (
                    <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl border border-[#4a3b2c] bg-[#120e0c] p-2">
                      {TOKEN_TYPES.map((tk) => (
                        <button
                          key={tk}
                          type="button"
                          onClick={() => {
                            onToggleBossToken(activeGate.uid, tk, 'add');
                            setBossTokenPicker(false);
                          }}
                          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#221b17] active:scale-95"
                        >
                          <TokenIcon type={tk} size={28} />
                        </button>
                      ))}
                    </div>
                  )}

                  {!activeGate.defeated && (
                    <button
                      type="button"
                      onClick={() => onAdvanceGate(activeGate.uid)}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 text-sm font-bold text-white shadow active:scale-[0.98]"
                    >
                      <Trophy className="h-4 w-4" />
                      <span>{activeGateIdx === 2 ? 'Win Game!' : 'Defeat Boss → Next Gate'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Cards on Gate */}
              {gateCardsExpanded && activeGate.cardsOnGate.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#3d3025] bg-[#120e0c] p-2.5">
                  {activeGate.cardsOnGate.map((gc) => {
                    const def = getSoulDef(gc.cardId);
                    return (
                      <div key={gc.uid} className="flex flex-col gap-1.5">
                        <img
                          src={def.image}
                          alt={def.rank}
                          referrerPolicy="no-referrer"
                          onClick={() => onInspect({ type: 'soul', card: gc, location: 'On Gate' })}
                          className="w-full cursor-pointer rounded-lg"
                        />
                        <div className="grid grid-cols-2 gap-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => onMoveGateCard(activeGate.uid, gc.uid, 'discardPile')}
                            className="min-h-[40px] rounded-lg bg-emerald-900/80 text-emerald-100"
                          >
                            Discard
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveGateCard(activeGate.uid, gc.uid, 'lostPile')}
                            className="min-h-[40px] rounded-lg bg-red-900/80 text-red-100"
                          >
                            Lost
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* MINION DECK & DISCARD */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={MINION_BACK_IMAGE}
                  alt="Minion Deck"
                  referrerPolicy="no-referrer"
                  onClick={onRevealMinion}
                  className="h-20 w-28 shrink-0 cursor-pointer rounded-lg border border-[#3d3025] object-cover"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="text-[#f3ece0]">Minion Deck</span>
                    <span className="font-mono-num text-amber-300">{state.minionDeck.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRevealMinion}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-amber-700 text-sm font-bold text-white active:scale-[0.98]"
                  >
                    Reveal Minion into Play
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={onShuffleMinionDeck}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2b221b] text-[#e6d8c3]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Shuffle Minions</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPile('minionDiscard')}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#251d17] px-2 text-[#cbbba2]"
                >
                  <span className="truncate">
                    {topMinionDiscard
                      ? ALL_MINIONS.find((m) => m.id === topMinionDiscard)?.name
                      : 'Minion Discard'}
                  </span>
                  <span className="font-mono-num text-amber-300">({state.minionDiscard.length})</span>
                </button>
              </div>
            </section>

            {/* ACTIVE MINIONS */}
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-sm font-bold text-amber-300">
                  ACTIVE MINIONS ({state.activeMinions.length})
                </h2>
              </div>

              {state.activeMinions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#342920] bg-[#14100d] py-8 px-4 text-center text-sm text-[#8c7a62]">
                  No Minions in play — tap "Reveal Minion into Play" above.
                </div>
              ) : (
                state.activeMinions.map((enemy) => {
                  const mDef = ALL_MINIONS.find((m) => m.id === enemy.minionId)!;
                  const isDefeated = enemy.damage >= mDef.hp;
                  const showTokens = minionTokenPickerUid === enemy.uid;

                  return (
                    <div
                      key={enemy.uid}
                      className={`rounded-2xl border p-3 space-y-2.5 ${
                        isDefeated
                          ? 'border-red-600 bg-red-950/30'
                          : 'border-[#3a2e23] bg-[#1a1512]/90'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-sm font-bold text-[#f3ece0]">
                            {mDef.name}
                          </div>
                          <div className="text-xs text-[#a8957a]">
                            {mDef.type} · Damage:{' '}
                            <strong className="font-mono-num text-red-300">
                              {enemy.damage}/{mDef.hp}
                            </strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onInspect({ type: 'minion', minionId: enemy.minionId, enemyUid: enemy.uid })
                          }
                          className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2b221b] text-[#e6d8c3]"
                        >
                          <ZoomIn className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="relative overflow-hidden rounded-xl bg-black/40">
                        <img
                          src={mDef.image}
                          alt={mDef.name}
                          referrerPolicy="no-referrer"
                          onClick={() =>
                            onInspect({ type: 'minion', minionId: enemy.minionId, enemyUid: enemy.uid })
                          }
                          className="w-full cursor-pointer rounded-xl object-contain"
                        />
                        <div className="absolute left-2 top-2 flex items-center gap-1 rounded-lg bg-black/85 px-2.5 py-1 text-xs font-bold text-white">
                          <TokenIcon type={enemy.damage >= 3 ? 'dmg3' : 'dmg1'} size={16} />
                          <span className="font-mono-num">
                            {enemy.damage}/{mDef.hp}
                          </span>
                        </div>
                        {enemy.tokens.length > 0 && (
                          <div className="absolute right-2 bottom-2 flex flex-wrap gap-1 rounded-lg bg-black/85 p-1.5">
                            {enemy.tokens.map((tk, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  onAdjustMinionToken(enemy.uid, tk, 'remove', idx, false)
                                }
                                title="Tap to remove token"
                              >
                                <TokenIcon type={tk} size={24} />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, -1)}
                          className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#e6d8c3]"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, 1)}
                          className="min-h-[44px] rounded-xl bg-red-900/90 text-red-100"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, 3)}
                          className="min-h-[44px] rounded-xl bg-red-900/90 text-red-100"
                        >
                          +3
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMinionTokenPickerUid(showTokens ? null : enemy.uid)
                          }
                          className="min-h-[44px] rounded-xl bg-[#2b221b] text-amber-300"
                        >
                          + Token
                        </button>
                      </div>

                      {showTokens && (
                        <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl border border-[#4a3b2c] bg-[#120e0c] p-2">
                          {TOKEN_TYPES.map((tk) => (
                            <button
                              key={tk}
                              type="button"
                              onClick={() => {
                                onAdjustMinionToken(enemy.uid, tk, 'add', undefined, false);
                                setMinionTokenPickerUid(null);
                              }}
                              className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#221b17] active:scale-95"
                            >
                              <TokenIcon type={tk} size={28} />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => onReturnMinionToDeck(enemy.uid, 'second')}
                          className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#cbbba2]"
                        >
                          Put 2nd in Deck
                        </button>
                        <button
                          type="button"
                          onClick={() => onDefeatMinion(enemy.uid)}
                          className={`min-h-[44px] rounded-xl ${
                            isDefeated
                              ? 'bg-emerald-700 text-white'
                              : 'bg-[#362b22] text-[#e6d8c3]'
                          }`}
                        >
                          Defeat → Discard
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}

        {/* ================= TAB 3: HERO, HAND & BANK ================= */}
        {activeTab === 'hero' && (
          <div className="space-y-3 pb-4">
            {/* 2P Switcher */}
            {state.playerCount === 2 && (
              <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-2 space-y-2">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#100d0b] p-1">
                  {state.players.map((pl) => {
                    const cDef = ALL_CHARACTERS.find((c) => c.id === pl.characterId)!;
                    const isViewed = pl.playerIndex === pIdx;
                    const isActive = pl.playerIndex === state.activePlayerIndex;
                    const hpLeft = Math.max(0, cDef.maxHp - pl.damage);
                    return (
                      <button
                        key={pl.playerIndex}
                        type="button"
                        onClick={() => {
                          onSelectViewedPlayer(pl.playerIndex);
                          setCardSheet(null);
                        }}
                        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-2 text-xs font-bold ${
                          isViewed ? 'bg-amber-800 text-white' : 'text-[#b5a389]'
                        }`}
                      >
                        <span className="truncate">
                          P{pl.playerIndex + 1}: {cDef.name} ({hpLeft}♥)
                        </span>
                        {isActive && <span className="text-[10px] text-amber-200">●</span>}
                      </button>
                    );
                  })}
                </div>
                {pIdx !== state.activePlayerIndex && (
                  <button
                    type="button"
                    onClick={() => onSetActivePlayer(pIdx)}
                    className="min-h-[44px] w-full rounded-xl bg-[#2b221b] text-xs font-bold text-amber-300"
                  >
                    Set P{pIdx + 1} Active Turn
                  </button>
                )}
              </section>
            )}

            {/* Character Card + HP / Damage */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-3">
              <div className="flex gap-3">
                <div className="flex w-36 shrink-0 flex-col gap-2">
                  <div className="relative overflow-hidden rounded-xl bg-black/40">
                    <img
                      src={player.side === 'radiant' ? charDef.radiantImage : charDef.infernalImage}
                      alt={charDef.name}
                      referrerPolicy="no-referrer"
                      onClick={() => onInspect({ type: 'character', playerIndex: pIdx })}
                      className="w-full cursor-pointer rounded-xl object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => onInspect({ type: 'character', playerIndex: pIdx })}
                      className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-black/75 text-[#f3ece0]"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFlipCharacterSide(pIdx)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${
                      player.side === 'radiant'
                        ? 'bg-amber-800 text-amber-50'
                        : 'border border-indigo-700/60 bg-indigo-950 text-indigo-100'
                    }`}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>{player.side === 'radiant' ? 'Radiant' : 'Infernal'}</span>
                  </button>
                </div>

                {/* Vitals & Penance */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                  <div className="rounded-xl border border-[#2f251d] bg-[#14100d] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span className="font-mono-num text-[#f3ece0]">
                        ♥ {remainingHp}/{charDef.maxHp}
                      </span>
                      <span className="flex items-center gap-1 font-mono-num text-red-400">
                        <TokenIcon type={player.damage >= 3 ? 'dmg3' : 'dmg1'} size={16} />
                        {player.damage} dmg
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => onAdjustPlayerDamage(pIdx, -1)}
                        className="min-h-[44px] rounded-xl bg-[#2b221b] text-emerald-300"
                      >
                        Heal -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustPlayerDamage(pIdx, 1)}
                        className="min-h-[44px] rounded-xl bg-red-950/90 text-red-200"
                      >
                        +1 DMG
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustPlayerDamage(pIdx, 3)}
                        className="min-h-[44px] rounded-xl bg-red-950/90 text-red-200"
                      >
                        +3 DMG
                      </button>
                      <button
                        type="button"
                        onClick={() => onClearPlayerDamage(pIdx)}
                        className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#cbbba2]"
                      >
                        Clear 0
                      </button>
                    </div>
                  </div>

                  {!state.variants.prettyPenance && (
                    <div className="rounded-xl border border-[#2f251d] bg-[#14100d] p-2.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[#e6d8c3]">
                        <TokenIcon
                          type={player.penanceFlipped ? 'penance_back' : 'penance_front'}
                          size={20}
                        />
                        <span className="truncate font-semibold">
                          {player.penanceOnAbility
                            ? `Penance on Ab ${player.penanceOnAbility}`
                            : 'Penance w/ Hero'}
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        {player.penanceOnAbility !== null && (
                          <button
                            type="button"
                            onClick={() => onPlacePenance(pIdx, null)}
                            className="min-h-[40px] flex-1 rounded-lg bg-[#2b221b] text-xs font-semibold text-[#e6d8c3]"
                          >
                            Reset
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onFlipPenance(pIdx)}
                          className="min-h-[40px] flex-1 rounded-lg bg-[#2b221b] text-xs font-semibold text-amber-200"
                        >
                          Flip
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Personal Token Stash */}
              <div className="rounded-xl border border-[#2f251d] bg-[#14100d] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#a8957a]">
                    Personal Token Stash
                  </span>
                  {state.playerCount === 2 && (
                    <button
                      type="button"
                      onClick={() => setTokenTransferMode((v) => !v)}
                      className={`flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
                        tokenTransferMode
                          ? 'bg-sky-700 text-white'
                          : 'bg-[#261e18] text-[#cbbba2]'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{tokenTransferMode ? 'Tap - to Give' : 'Give Mode'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {TOKEN_LIST.map((tk) => {
                    const count = player.tokens[tk] ?? 0;
                    return (
                      <div
                        key={tk}
                        className="flex items-center justify-between rounded-xl bg-[#201914] p-1"
                      >
                        <button
                          type="button"
                          disabled={count === 0}
                          onClick={() => {
                            if (tokenTransferMode && count > 0) {
                              onGiveTokenToTeammate(pIdx, tk);
                            } else {
                              onAdjustPlayerToken(pIdx, tk, -1);
                            }
                          }}
                          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#2b221b] text-[#f3ece0] disabled:opacity-30 active:scale-95"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <div className="flex items-center gap-1.5">
                          <TokenIcon type={tk} size={22} />
                          <span className="font-mono-num text-sm font-bold text-[#f3ece0]">
                            {count}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAdjustPlayerToken(pIdx, tk, 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#2b221b] text-amber-300 active:scale-95"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* HAND */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-amber-300">
                  HAND ({player.hand.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onDrawToHand(3)}
                  className="min-h-[40px] rounded-lg bg-[#2e241d] px-3 text-xs font-bold text-[#f3ece0]"
                >
                  + Draw 3
                </button>
              </div>
              {player.hand.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#342920] bg-[#14100d] py-6 text-center text-xs text-[#8c7a62]">
                  Hand is empty — draw cards from the Soul Deck.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {player.hand.map((card) => {
                    const def = getSoulDef(card.cardId);
                    return (
                      <div
                        key={card.uid}
                        onClick={() => setCardSheet({ zone: 'hand', cardUid: card.uid })}
                        className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-[#342920] bg-[#14100d] p-2 active:scale-[0.98]"
                      >
                        <img
                          src={def.image}
                          alt={`${def.rank} of ${def.suit}`}
                          referrerPolicy="no-referrer"
                          className="w-full rounded-lg object-cover shadow"
                        />
                        <div className="flex min-h-[40px] items-center justify-center rounded-lg bg-amber-800/80 text-xs font-bold text-amber-50">
                          Play / Move
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* BANK */}
            <section className="rounded-2xl border border-[#3a2e23] bg-[#1a1512]/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2
                  className={`font-display text-sm font-bold ${
                    player.bank.length > 3 ? 'text-red-400' : 'text-sky-300'
                  }`}
                >
                  BANK ({player.bank.length}/3)
                </h2>
                {player.bank.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onDiscardEntireBank(pIdx)}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg bg-red-950/80 px-3 text-xs font-bold text-red-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Bank</span>
                  </button>
                )}
              </div>
              {player.bank.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#342920] bg-[#14100d] py-6 text-center text-xs text-[#8c7a62]">
                  Bank is empty.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {player.bank.map((card) => {
                    const def = getSoulDef(card.cardId);
                    return (
                      <div
                        key={card.uid}
                        onClick={() => setCardSheet({ zone: 'bank', cardUid: card.uid })}
                        className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-[#342920] bg-[#14100d] p-2 active:scale-[0.98]"
                      >
                        <img
                          src={def.image}
                          alt={`${def.rank} of ${def.suit}`}
                          referrerPolicy="no-referrer"
                          className="w-full rounded-lg object-cover shadow"
                        />
                        <div className="flex min-h-[40px] items-center justify-center rounded-lg bg-sky-900/80 text-xs font-bold text-sky-50">
                          Move Bank Card
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= TAB 4: ABILITIES ================= */}
        {activeTab === 'abilities' && (
          <div className="space-y-3 pb-4">
            {state.playerCount === 2 && (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#100d0b] p-1 border border-[#342920]">
                {state.players.map((pl) => {
                  const cDef = ALL_CHARACTERS.find((c) => c.id === pl.characterId)!;
                  const isViewed = pl.playerIndex === pIdx;
                  return (
                    <button
                      key={pl.playerIndex}
                      type="button"
                      onClick={() => onSelectViewedPlayer(pl.playerIndex)}
                      className={`min-h-[44px] rounded-lg px-2 text-xs font-bold ${
                        isViewed ? 'bg-amber-800 text-white' : 'text-[#b5a389]'
                      }`}
                    >
                      P{pl.playerIndex + 1}: {cDef.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">{charDef.abilities.map(renderMobileAbilityCard)}</div>

            <div className="space-y-2.5 pt-1">
              {renderMobileUpgrade(charDef.upgrades.find((u) => u.level === 2)!)}
              {renderMobileUpgrade(charDef.upgrades.find((u) => u.level === 3)!)}
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM NAVIGATION BAR (60px + safe area inset) */}
      <nav className="grid h-[60px] shrink-0 grid-cols-4 items-center border-t border-[#3d3024] bg-[#14100d]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {(
          [
            { id: 'river', label: `River (${state.river.length})`, icon: Layers },
            { id: 'foes', label: `Foes (${state.activeMinions.length})`, icon: Swords },
            { id: 'hero', label: `Hero (${remainingHp}♥)`, icon: User },
            { id: 'abilities', label: 'Abilities', icon: ScrollText },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-amber-300' : 'text-[#9e8c74]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* CARD ACTION BOTTOM SHEET (River / Hand / Bank) */}
      {cardSheet && sheetCard && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
          onClick={() => setCardSheet(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border-t border-[#4a3b2c] bg-[#191411] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl space-y-3 max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-[#4a3b2c]" />

            <div className="flex items-center gap-3">
              <img
                src={getSoulDef(sheetCard.cardId).image}
                alt={getSoulDef(sheetCard.cardId).rank}
                referrerPolicy="no-referrer"
                onClick={() =>
                  onInspect({
                    type: 'soul',
                    card: sheetCard,
                    location:
                      cardSheet.zone === 'river'
                        ? 'In The River'
                        : cardSheet.zone === 'hand'
                        ? 'In Hand'
                        : 'In Bank',
                  })
                }
                className="w-24 shrink-0 cursor-pointer rounded-xl shadow-lg"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <div className="font-display text-base font-bold text-[#f3ece0]">
                    {getSoulDef(sheetCard.cardId).rank} of{' '}
                    {getSoulDef(sheetCard.cardId).suit.toUpperCase()}
                  </div>
                  <div className="text-xs text-[#a8957a]">
                    {getSoulDef(sheetCard.cardId).alignment.toUpperCase()} ·{' '}
                    {cardSheet.zone.toUpperCase()}
                    {sheetCard.tokens.length > 0 && (
                      <span className="ml-1.5 font-mono-num font-bold text-amber-300">
                        → {formatValueLabel(getEffectiveValue(sheetCard))}{' '}
                        {SUIT_GLYPHS[getEffectiveSuit(sheetCard)]}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'soul',
                      card: sheetCard,
                      location:
                        cardSheet.zone === 'river'
                          ? 'In The River'
                          : cardSheet.zone === 'hand'
                          ? 'In Hand'
                          : 'In Bank',
                    })
                  }
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2b221b] px-3 text-xs font-semibold text-[#f3ece0]"
                >
                  <ZoomIn className="h-4 w-4" />
                  <span>Full Screen Zoom</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setCardSheet(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2e241d] text-[#f3ece0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* River-specific Token Attachment */}
            {cardSheet.zone === 'river' && (
              <div className="rounded-2xl border border-[#342920] bg-[#120e0c] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#e6d8c3]">Attach Suit / +-1 Token</span>
                  <button
                    type="button"
                    onClick={() => setTokenSourcePlayer((v) => !v)}
                    className="min-h-[36px] rounded-lg bg-[#261e18] px-2.5 text-xs font-semibold text-amber-200"
                  >
                    {tokenSourcePlayer
                      ? `From ${player.characterId.toUpperCase()} Stash`
                      : 'From Supply'}
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {TOKEN_TYPES.map((tk) => {
                    const count = player.tokens[tk] ?? 0;
                    const disabled = tokenSourcePlayer && count <= 0;
                    return (
                      <button
                        key={tk}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          onApplyTokenToRiverCard(sheetCard.uid, tk, tokenSourcePlayer)
                        }
                        className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#201914] p-1 disabled:opacity-25 active:scale-95"
                      >
                        <TokenIcon type={tk} size={24} />
                        {tokenSourcePlayer && (
                          <span className="font-mono-num text-[10px] font-bold text-[#cbbba2]">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {sheetCard.tokens.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#292019] pt-2">
                    <span className="text-[11px] text-[#a8957a]">Tap to remove:</span>
                    {sheetCard.tokens.map((tk, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onRemoveTokenFromRiverCard(sheetCard.uid, idx, tokenSourcePlayer)
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2b221b]"
                      >
                        <TokenIcon type={tk} size={22} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Move / Play Actions */}
            {cardSheet.zone === 'river' && (
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onToggleRiverSelect(sheetCard.uid);
                    setCardSheet(null);
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl ${
                    sheetCard.selected ? 'bg-emerald-700 text-white' : 'bg-[#2e241d] text-[#f3ece0]'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>{sheetCard.selected ? 'Unmark Used' : 'Mark Used'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSwapRiverWithDeckTop(sheetCard.uid);
                    setCardSheet(null);
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2e241d] text-amber-200"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                  <span>Tamper Swap Top</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'discardPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-emerald-800 text-white"
                >
                  Move to Discard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'lostPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-red-900/90 text-red-100"
                >
                  Shred to Lost
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'hand');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#f3ece0]"
                >
                  To Hand
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'bank');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-sky-900 text-sky-100"
                >
                  To Bank
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'gate');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#f3ece0]"
                >
                  Place on Gate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveRiverCard(sheetCard.uid, 'soulDeckTop');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#cbbba2]"
                >
                  Return Deck Top
                </button>
              </div>
            )}

            {cardSheet.zone === 'hand' && (
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'river');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-amber-700 text-white"
                >
                  Add to River
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'discardPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-emerald-800 text-white"
                >
                  Play Action → Discard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'bank');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-sky-900 text-sky-100"
                >
                  Move to Bank
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'gate');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2e241d] text-[#f3ece0]"
                >
                  Place on Gate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'lostPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-red-900/90 text-red-100"
                >
                  Shred to Lost
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveHandCard(pIdx, sheetCard.uid, 'soulDeckTop');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2b221b] text-[#cbbba2]"
                >
                  Return Deck Top
                </button>
              </div>
            )}

            {cardSheet.zone === 'bank' && (
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onMoveBankCard(pIdx, sheetCard.uid, 'hand');
                    setCardSheet(null);
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-sky-800 text-white"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>Move to Hand</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveBankCard(pIdx, sheetCard.uid, 'gate');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#2e241d] text-[#f3ece0]"
                >
                  Place on Gate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveBankCard(pIdx, sheetCard.uid, 'discardPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-emerald-800 text-white"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveBankCard(pIdx, sheetCard.uid, 'lostPile');
                    setCardSheet(null);
                  }}
                  className="min-h-[44px] rounded-xl bg-red-900/90 text-red-100"
                >
                  Shred to Lost
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMoveBankCard(pIdx, sheetCard.uid, 'river');
                    setCardSheet(null);
                  }}
                  className="col-span-2 min-h-[44px] rounded-xl bg-amber-700 text-white"
                >
                  Add to River
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TABLE MENU BOTTOM SHEET */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border-t border-[#4a3b2c] bg-[#191411] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[#4a3b2c]" />

            <div className="flex items-center justify-between pb-2 border-b border-[#32271e]">
              <span className="font-display text-base font-bold text-[#f3ece0]">Tabletop Menu</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2e241d] text-[#f3ece0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSave();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#241c17] px-4 text-sm font-semibold text-emerald-300"
            >
              <Save className="h-4 w-4" />
              <span>Save & Backup on Device</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenRules();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#241c17] px-4 text-sm font-semibold text-[#f3ece0]"
            >
              <BookOpen className="h-4 w-4 text-amber-400" />
              <span>Rules & Keywords Reference</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenLog();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#241c17] px-4 text-sm font-semibold text-[#f3ece0]"
            >
              <ScrollText className="h-4 w-4 text-amber-400" />
              <span>Tabletop Action Log</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenOnline();
              }}
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-[#241c17] px-4 text-sm font-semibold text-[#f3ece0]"
            >
              <span className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-amber-400" />
                <span>Online Co-op Room</span>
              </span>
              {roomCode && (
                <span className="font-mono-num text-xs text-emerald-400">{roomCode}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onToggleLayoutMode();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#241c17] px-4 text-sm font-semibold text-amber-200"
            >
              <Monitor className="h-4 w-4" />
              <span>Switch to Original Desktop / Tablet Mode</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSetup();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#2b211a] px-4 text-sm font-semibold text-amber-200"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Game Setup / New Game</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const TOKEN_LIST: TokenType[] = ['diamond', 'heart', 'club', 'spade', 'plus1', 'minus1'];
