import React, { useState } from 'react';
import {
  ALL_GATE_BOSSES,
  ALL_MINIONS,
  MINION_BACK_IMAGE,
  SOUL_BACK_IMAGE,
  TokenType,
} from '../data/cards';
import { CardInstance, GameState, InspectTarget } from '../types/game';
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
  ZoomIn,
  RotateCw,
  Shuffle,
  Layers,
  Trash2,
  Flame,
  Plus,
  Minus,
  CheckSquare,
  Square,
  Eye,
  Trophy,
  ArrowRightLeft,
} from 'lucide-react';

interface ArenaSectionProps {
  state: GameState;
  viewedPlayerIndex: 0 | 1;
  onInspect: (target: InspectTarget) => void;
  onOpenPile: (pile: PileKind) => void;
  // Gate & Boss actions
  onFlipGateBoss: (gateUid: string) => void;
  onAdjustBossDamage: (gateUid: string, delta: number) => void;
  onToggleBossToken: (gateUid: string, token: TokenType, action: 'add' | 'remove', idx?: number) => void;
  onAdvanceGate: (gateUid: string) => void;
  onMoveGateCard: (gateUid: string, cardUid: string, to: 'discardPile' | 'lostPile' | 'hand' | 'river') => void;
  // Minion actions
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
  // River actions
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
}

const TOKEN_TYPES: TokenType[] = ['diamond', 'heart', 'club', 'spade', 'plus1', 'minus1'];

const SUIT_GLYPHS: Record<string, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const ArenaSection: React.FC<ArenaSectionProps> = ({
  state,
  viewedPlayerIndex,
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
}) => {
  const [selectedRiverUid, setSelectedRiverUid] = useState<string | null>(null);
  const [tokenSourcePlayer, setTokenSourcePlayer] = useState<boolean>(true);
  const [bossTokenPicker, setBossTokenPicker] = useState(false);
  const [minionTokenPickerUid, setMinionTokenPickerUid] = useState<string | null>(null);
  const [gateCardsExpanded, setGateCardsExpanded] = useState(false);

  const activeGateIdx = getActiveGateIndex(state.gateStack);
  const activeGate = state.gateStack[activeGateIdx];
  const gateDef = ALL_GATE_BOSSES.find((g) => g.id === activeGate.gateBossId)!;
  const allGatesCleared = state.gateStack.every((g) => g.defeated);

  const selectedRiverCard: CardInstance | undefined = state.river.find(
    (c) => c.uid === selectedRiverUid
  );

  const topDiscard = state.discardPile[0];
  const topLost = state.lostPile[0];
  const topMinionDiscard = state.minionDiscard[0];

  const viewedPlayer = state.players[viewedPlayerIndex] ?? state.players[0];

  const renderSuitBadge = (card: CardInstance) => {
    if (card.tokens.length === 0) return null;
    const effVal = getEffectiveValue(card);
    const effSuit = getEffectiveSuit(card);
    return (
      <span className="rounded bg-black/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-300 shadow">
        {formatValueLabel(effVal)} {SUIT_GLYPHS[effSuit]}
      </span>
    );
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-2 px-2.5 py-1.5">
      {/* UPPER ARENA ROW: Gate/Boss Stack + Active Minions */}
      <div className="grid grid-cols-12 gap-2.5 min-h-0 flex-[0.95]">
        {/* GATE / BOSS STACK (4 cols on tablet/desktop) */}
        <div className="col-span-4 lg:col-span-4 flex flex-col justify-between rounded-xl border border-[#3a2e23] bg-[#1a1512]/90 p-2 min-h-0">
          <div className="flex items-center justify-between gap-2 pb-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-xs font-bold text-amber-300 whitespace-nowrap">
                {allGatesCleared
                  ? 'ALL GATES CLEARED'
                  : activeGate.flippedToBoss
                  ? `BOSS ${activeGateIdx + 1}/3`
                  : `GATE ${activeGateIdx + 1}/3`}
              </span>
              <span className="text-[11px] text-[#a8957a] truncate">
                Minion Req: <strong className="text-[#f3ece0] font-mono-num">{gateDef.minionReq}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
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
                className="rounded bg-[#2b221b] p-1 text-[#cbbba2] hover:bg-[#3b2e24] hover:text-white"
                title="Zoom Gate/Boss Card"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onFlipGateBoss(activeGate.uid)}
                className="flex items-center gap-1 rounded bg-amber-800/80 px-2 py-1 text-[10.5px] font-semibold text-amber-50 hover:bg-amber-700 whitespace-nowrap"
                title="Flip between Gate and Boss"
              >
                <RotateCw className="h-3 w-3" />
                <span>{activeGate.flippedToBoss ? 'To Gate' : 'Flip Boss'}</span>
              </button>
            </div>
          </div>

          {/* Card Image + Overlay Controls */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-lg bg-[#120e0c]">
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
              className="h-full w-full cursor-pointer object-contain"
            />

            {/* Boss HP / Damage Badge */}
            {activeGate.flippedToBoss && (
              <div className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-md bg-black/85 px-2 py-0.5 text-[11px] font-bold text-white shadow">
                <TokenIcon type={activeGate.damage >= 3 ? 'dmg3' : 'dmg1'} size={15} />
                <span className="font-mono-num">
                  {activeGate.damage} / {gateDef.bossHp}
                </span>
              </div>
            )}

            {/* Cards on Gate Badge */}
            {activeGate.cardsOnGate.length > 0 && (
              <button
                type="button"
                onClick={() => setGateCardsExpanded((v) => !v)}
                className="absolute left-1.5 bottom-1.5 flex items-center gap-1 rounded-md bg-amber-900/95 px-2 py-0.5 text-[11px] font-bold text-amber-100 shadow hover:bg-amber-800"
              >
                <Layers className="h-3 w-3" />
                <span>{activeGate.cardsOnGate.length} on Gate</span>
              </button>
            )}

            {/* Boss Attached Tokens */}
            {activeGate.tokens.length > 0 && (
              <div className="absolute right-1.5 bottom-1.5 flex flex-wrap gap-0.5 rounded-md bg-black/80 p-1">
                {activeGate.tokens.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onToggleBossToken(activeGate.uid, t, 'remove', i)}
                    title="Click to remove token from Boss"
                  >
                    <TokenIcon type={t} size={18} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Gate/Boss Bottom Controls */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 shrink-0">
            {activeGate.flippedToBoss ? (
              <>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onAdjustBossDamage(activeGate.uid, -1)}
                    className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[11px] font-bold text-[#e6d8c3] hover:bg-[#3a2d24]"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustBossDamage(activeGate.uid, 1)}
                    className="flex items-center gap-0.5 rounded bg-red-900/80 px-1.5 py-0.5 text-[11px] font-bold text-red-100 hover:bg-red-800"
                  >
                    <TokenIcon type="dmg1" size={13} />
                    <span>+1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustBossDamage(activeGate.uid, 3)}
                    className="flex items-center gap-0.5 rounded bg-red-900/80 px-1.5 py-0.5 text-[11px] font-bold text-red-100 hover:bg-red-800"
                  >
                    <TokenIcon type="dmg3" size={13} />
                    <span>+3</span>
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setBossTokenPicker((v) => !v)}
                      className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-300 hover:bg-[#3a2d24]"
                    >
                      + Token
                    </button>
                    {bossTokenPicker && (
                      <div className="absolute bottom-full left-0 z-30 mb-1 flex gap-1 rounded-lg border border-[#4a3b2c] bg-[#191411] p-1.5 shadow-xl">
                        {TOKEN_TYPES.map((tk) => (
                          <button
                            key={tk}
                            type="button"
                            onClick={() => {
                              onToggleBossToken(activeGate.uid, tk, 'add');
                              setBossTokenPicker(false);
                            }}
                            className="hover:scale-110 transition-transform"
                          >
                            <TokenIcon type={tk} size={22} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {!activeGate.defeated && (
                  <button
                    type="button"
                    onClick={() => onAdvanceGate(activeGate.uid)}
                    className="flex items-center gap-1 rounded bg-emerald-800 px-2 py-0.5 text-[10.5px] font-bold text-emerald-50 hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <Trophy className="h-3 w-3" />
                    <span>{activeGateIdx === 2 ? 'Win Game!' : 'Defeat -> Next Gate'}</span>
                  </button>
                )}
              </>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-[#cbbba2]" title={gateDef.unlockRequirement}>
                  Req: <strong className="text-[#f3ece0]">{gateDef.unlockRequirement}</strong>
                </span>
                {activeGate.cardsOnGate.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setGateCardsExpanded((v) => !v)}
                    className="shrink-0 rounded bg-[#2b221b] px-2 py-0.5 text-[10.5px] font-semibold text-amber-300 hover:bg-[#3a2d24]"
                  >
                    {gateCardsExpanded ? 'Hide Cards' : 'Manage Cards'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Popover Drawer for Cards on Gate */}
          {gateCardsExpanded && activeGate.cardsOnGate.length > 0 && (
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto rounded-lg border border-[#3d3025] bg-[#120e0c] p-1.5">
              {activeGate.cardsOnGate.map((gc) => {
                const def = getSoulDef(gc.cardId);
                return (
                  <div key={gc.uid} className="flex w-16 shrink-0 flex-col gap-1">
                    <img
                      src={def.image}
                      alt={def.rank}
                      referrerPolicy="no-referrer"
                      onClick={() => onInspect({ type: 'soul', card: gc, location: 'On Gate' })}
                      className="w-full cursor-pointer rounded"
                    />
                    <div className="grid grid-cols-2 gap-0.5 text-[9px] font-bold">
                      <button
                        type="button"
                        onClick={() => onMoveGateCard(activeGate.uid, gc.uid, 'discardPile')}
                        className="rounded bg-emerald-900/70 py-0.5 text-emerald-100 hover:bg-emerald-800"
                        title="Discard"
                      >
                        Dsc
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveGateCard(activeGate.uid, gc.uid, 'lostPile')}
                        className="rounded bg-red-900/70 py-0.5 text-red-100 hover:bg-red-800"
                        title="Shred to Lost"
                      >
                        Lst
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MINION DECK, DISCARD & ACTIVE MINIONS (8 cols) */}
        <div className="col-span-8 lg:col-span-8 flex gap-2 rounded-xl border border-[#3a2e23] bg-[#1a1512]/90 p-2 min-h-0">
          {/* Minion Deck & Discard Column */}
          <div className="flex w-32 shrink-0 flex-col justify-between gap-1.5 border-r border-[#2e241b] pr-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#d6c5ab]">
              <span>Minions</span>
              <span className="font-mono-num text-amber-300">{state.minionDeck.length}</span>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-1.5 justify-center">
              {/* Minion Deck */}
              <div className="relative flex-1 min-h-0 overflow-hidden rounded-md border border-[#3d3025] bg-[#120e0c]">
                <img
                  src={MINION_BACK_IMAGE}
                  alt="Minion Deck"
                  referrerPolicy="no-referrer"
                  onClick={onRevealMinion}
                  className="h-full w-full cursor-pointer object-cover opacity-90 hover:opacity-100"
                  title="Click to reveal Minion into play"
                />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/80 py-0.5 text-center text-[10px] font-bold text-amber-200">
                  Deck ({state.minionDeck.length})
                </span>
              </div>

              {/* Minion Discard */}
              <button
                type="button"
                onClick={() => onOpenPile('minionDiscard')}
                className="relative flex items-center justify-between rounded border border-[#342920] bg-[#14100d] px-2 py-1 text-[10.5px] font-semibold text-[#cbbba2] hover:border-amber-600/60"
                title="Browse Minion Discard"
              >
                <span className="truncate">
                  {topMinionDiscard
                    ? ALL_MINIONS.find((m) => m.id === topMinionDiscard)?.name
                    : 'Discard'}
                </span>
                <span className="font-mono-num text-amber-300">{state.minionDiscard.length}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 shrink-0">
              <button
                type="button"
                onClick={onRevealMinion}
                className="rounded bg-amber-700 py-1 text-[10.5px] font-bold text-white hover:bg-amber-600"
              >
                Reveal
              </button>
              <button
                type="button"
                onClick={onShuffleMinionDeck}
                className="flex items-center justify-center rounded bg-[#2b221b] py-1 text-[#e6d8c3] hover:bg-[#3a2d24]"
                title="Shuffle Minion Deck"
              >
                <Shuffle className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Active Minions Strip */}
          <div className="flex flex-1 min-w-0 gap-2 overflow-x-auto pb-0.5">
            {state.activeMinions.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-xs text-[#8c7a62]">
                No Minions in play — click Reveal to draw from Minion Deck.
              </div>
            ) : (
              state.activeMinions.map((enemy) => {
                const mDef = ALL_MINIONS.find((m) => m.id === enemy.minionId)!;
                const isDefeated = enemy.damage >= mDef.hp;
                const showTokens = minionTokenPickerUid === enemy.uid;

                return (
                  <div
                    key={enemy.uid}
                    className={`flex w-64 lg:w-72 shrink-0 flex-col justify-between rounded-lg border p-1.5 transition-colors ${
                      isDefeated
                        ? 'border-red-600 bg-red-950/30'
                        : 'border-[#33281f] bg-[#14100d]'
                    }`}
                  >
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded bg-black/40">
                      <img
                        src={mDef.image}
                        alt={mDef.name}
                        referrerPolicy="no-referrer"
                        onClick={() =>
                          onInspect({ type: 'minion', minionId: enemy.minionId, enemyUid: enemy.uid })
                        }
                        className="h-full w-full cursor-pointer object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onInspect({ type: 'minion', minionId: enemy.minionId, enemyUid: enemy.uid })
                        }
                        className="absolute right-1 top-1 rounded bg-black/75 p-1 text-[#e6d8c3] hover:text-white"
                        title="Zoom Minion"
                      >
                        <ZoomIn className="h-3 w-3" />
                      </button>

                      {/* Damage Pill */}
                      <div className="absolute left-1 top-1 flex items-center gap-1 rounded bg-black/85 px-1.5 py-0.5 text-[11px] font-bold text-white">
                        <TokenIcon type={enemy.damage >= 3 ? 'dmg3' : 'dmg1'} size={14} />
                        <span className="font-mono-num">
                          {enemy.damage}/{mDef.hp}
                        </span>
                      </div>

                      {/* Attached Haunt / Misc Tokens */}
                      {enemy.tokens.length > 0 && (
                        <div className="absolute right-1 bottom-1 flex flex-wrap gap-0.5 rounded bg-black/85 p-1">
                          {enemy.tokens.map((tk, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                onAdjustMinionToken(enemy.uid, tk, 'remove', idx, false)
                              }
                              title="Click to remove token"
                            >
                              <TokenIcon type={tk} size={17} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Minion Controls */}
                    <div className="mt-1 flex items-center justify-between gap-1 shrink-0">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, -1)}
                          className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[10.5px] font-bold text-[#e6d8c3] hover:bg-[#3a2d24]"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, 1)}
                          className="flex items-center gap-0.5 rounded bg-red-900/80 px-1.5 py-0.5 text-[10.5px] font-bold text-red-100 hover:bg-red-800"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustMinionDamage(enemy.uid, 3)}
                          className="flex items-center gap-0.5 rounded bg-red-900/80 px-1.5 py-0.5 text-[10.5px] font-bold text-red-100 hover:bg-red-800"
                        >
                          +3
                        </button>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setMinionTokenPickerUid(showTokens ? null : enemy.uid)
                            }
                            className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-[#3a2d24]"
                            title="Attach Haunt/Suit token"
                          >
                            +Tk
                          </button>
                          {showTokens && (
                            <div className="absolute bottom-full left-0 z-30 mb-1 flex flex-col gap-1 rounded-lg border border-[#4a3b2c] bg-[#191411] p-1.5 shadow-xl">
                              <div className="text-[9.5px] text-[#b5a389] whitespace-nowrap">
                                Place token on {mDef.name}:
                              </div>
                              <div className="flex gap-1">
                                {TOKEN_TYPES.map((tk) => (
                                  <button
                                    key={tk}
                                    type="button"
                                    onClick={() => {
                                      onAdjustMinionToken(enemy.uid, tk, 'add', undefined, false);
                                      setMinionTokenPickerUid(null);
                                    }}
                                    className="hover:scale-110 transition-transform"
                                  >
                                    <TokenIcon type={tk} size={20} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onReturnMinionToDeck(enemy.uid, 'second')}
                          className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[10px] font-semibold text-[#cbbba2] hover:bg-[#3a2d24]"
                          title="Put 2nd from top of Minion Deck (Quickdraw)"
                        >
                          2nd
                        </button>
                        <button
                          type="button"
                          onClick={() => onDefeatMinion(enemy.uid)}
                          className={`rounded px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${
                            isDefeated
                              ? 'bg-emerald-700 text-white hover:bg-emerald-600'
                              : 'bg-[#362b22] text-[#e6d8c3] hover:bg-red-900/80'
                          }`}
                        >
                          Defeat
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* LOWER ARENA ROW: Soul Deck / Discard / Lost + The River */}
      <div className="grid grid-cols-12 gap-2.5 min-h-0 flex-[1.05]">
        {/* SOUL DECK, DISCARD, LOST (4 cols) */}
        <div className="col-span-4 lg:col-span-4 grid grid-cols-3 gap-2 rounded-xl border border-[#3a2e23] bg-[#1a1512]/90 p-2 min-h-0">
          {/* SOUL DECK */}
          <div className="flex flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-[#d6c5ab]">
              <span>Soul Deck</span>
              <span className="font-mono-num text-amber-300">{state.soulDeck.length}</span>
            </div>
            <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-md border border-[#3d3025] bg-[#120e0c]">
              <img
                src={SOUL_BACK_IMAGE}
                alt="Soul Deck"
                referrerPolicy="no-referrer"
                onClick={() => onDrawToHand(1)}
                className="h-full w-auto cursor-pointer object-contain hover:brightness-110"
                title="Click to draw 1 card to Active Hand"
              />
            </div>
            <div className="grid grid-cols-2 gap-1 shrink-0 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => onDealToRiver(6)}
                className="col-span-2 rounded bg-amber-700 py-1 text-white hover:bg-amber-600"
              >
                Deal 6 River
              </button>
              <button
                type="button"
                onClick={() => onDrawToHand(3)}
                className="rounded bg-[#2e241d] py-1 text-[#f3ece0] hover:bg-[#3d3027]"
              >
                Draw 3
              </button>
              <button
                type="button"
                onClick={() => onRevealSoulCards(2)}
                className="flex items-center justify-center gap-0.5 rounded bg-[#2e241d] py-1 text-amber-200 hover:bg-[#3d3027]"
                title="Reveal top 2 cards (Tamper / Bank / Gate)"
              >
                <Eye className="h-2.5 w-2.5" />
                <span>Rev 2</span>
              </button>
              <button
                type="button"
                onClick={() => onShredSoulCards(1)}
                className="rounded bg-red-950/80 py-0.5 text-red-200 hover:bg-red-900"
                title="Shred 1 card to Lost Pile"
              >
                Shred 1
              </button>
              <button
                type="button"
                onClick={() => onOpenPile('soulDeck')}
                className="rounded bg-[#251d17] py-0.5 text-[#cbbba2] hover:bg-[#342920]"
              >
                Browse
              </button>
            </div>
          </div>

          {/* DISCARD PILE */}
          <div className="flex flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-[#d6c5ab]">
              <span>Discard</span>
              <span className="font-mono-num text-emerald-300">{state.discardPile.length}</span>
            </div>
            <div
              onClick={() => onOpenPile('discardPile')}
              className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-md border border-dashed border-[#3d3025] bg-[#120e0c] cursor-pointer hover:border-emerald-600/60"
              title="Click to browse Discard Pile"
            >
              {topDiscard ? (
                <img
                  src={getSoulDef(topDiscard.cardId).image}
                  alt="Top Discard"
                  referrerPolicy="no-referrer"
                  className="h-full w-auto object-contain"
                />
              ) : (
                <span className="text-[10px] text-[#6d5c48]">Empty</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1 shrink-0 text-[10px] font-bold">
              <button
                type="button"
                onClick={onReshuffleDiscardIntoDeck}
                disabled={state.discardPile.length === 0}
                className="flex items-center justify-center gap-1 rounded bg-[#2e241d] py-1 text-[#f3ece0] hover:bg-[#3d3027] disabled:opacity-40"
              >
                <Shuffle className="h-2.5 w-2.5" />
                <span>To Deck</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPile('discardPile')}
                className="rounded bg-[#251d17] py-1 text-[#cbbba2] hover:bg-[#342920]"
              >
                Browse
              </button>
            </div>
          </div>

          {/* LOST PILE */}
          <div className="flex flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-[#d6c5ab]">
              <span>Lost Pile</span>
              <span className="font-mono-num text-red-400">{state.lostPile.length}</span>
            </div>
            <div
              onClick={() => onOpenPile('lostPile')}
              className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-md border border-dashed border-red-950/60 bg-[#120e0c] cursor-pointer hover:border-red-600/60"
              title="Click to browse Lost Pile"
            >
              {topLost ? (
                <img
                  src={getSoulDef(topLost.cardId).image}
                  alt="Top Lost"
                  referrerPolicy="no-referrer"
                  className="h-full w-auto object-contain"
                />
              ) : (
                <span className="text-[10px] text-[#6d5c48]">Empty</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-0.5 shrink-0 text-[10px] font-bold">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onRecycleLost(n)}
                  disabled={state.lostPile.length === 0}
                  className="rounded bg-emerald-950/90 py-1 text-emerald-200 hover:bg-emerald-900 disabled:opacity-40"
                  title={`Recycle ${n} (shuffle Lost and move top ${n} to Discard)`}
                >
                  Rec {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onOpenPile('lostPile')}
                className="col-span-3 rounded bg-[#251d17] py-1 text-[#cbbba2] hover:bg-[#342920]"
              >
                Browse / Pick
              </button>
            </div>
          </div>
        </div>

        {/* THE RIVER (8 cols) */}
        <div className="col-span-8 lg:col-span-8 flex flex-col justify-between rounded-xl border border-[#3a2e23] bg-[#1a1512]/90 p-2 min-h-0">
          {/* River Header & Batch Tools */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1 shrink-0">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xs font-bold tracking-wide text-amber-300">
                THE RIVER ({state.river.length})
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDealToRiver(1)}
                  className="rounded bg-[#2e241d] px-2 py-0.5 text-[10.5px] font-semibold text-[#f3ece0] hover:bg-[#3d3027]"
                >
                  +1 Card
                </button>
                <button
                  type="button"
                  onClick={() => onRevealSoulCards(1)}
                  className="rounded bg-[#2e241d] px-2 py-0.5 text-[10.5px] font-semibold text-amber-200 hover:bg-[#3d3027]"
                  title="Reveal top 1 card (Tamper 1 / Bank 1 / Gate 1)"
                >
                  Reveal 1
                </button>
                <button
                  type="button"
                  onClick={() => onRevealSoulCards(4)}
                  className="rounded bg-[#2e241d] px-2 py-0.5 text-[10.5px] font-semibold text-amber-200 hover:bg-[#3d3027]"
                  title="Reveal top 4 cards (Tamper 4)"
                >
                  Reveal 4
                </button>
                <button
                  type="button"
                  onClick={onShuffleSoulDeck}
                  className="rounded bg-[#2e241d] px-2 py-0.5 text-[10.5px] font-semibold text-[#cbbba2] hover:bg-[#3d3027]"
                  title="Shuffle Soul Deck"
                >
                  Shuffle Deck
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {state.river.some((c) => c.selected) && (
                <>
                  <button
                    type="button"
                    onClick={onClearRiverSelection}
                    className="rounded bg-[#2b221b] px-2 py-0.5 text-[10.5px] font-semibold text-[#cbbba2] hover:bg-[#3a2d24]"
                  >
                    Clear Marks
                  </button>
                  <button
                    type="button"
                    onClick={onResolveRiverUsedAndLost}
                    className="rounded bg-emerald-800 px-2.5 py-0.5 text-[10.5px] font-bold text-white hover:bg-emerald-700"
                    title="Send Marked cards to Discard and Unmarked cards to Lost Pile"
                  >
                    Used → Discard · Rest → Lost
                  </button>
                </>
              )}
            </div>
          </div>

          {/* River Cards Row */}
          <div className="flex flex-1 min-h-0 items-center justify-start gap-2 overflow-x-auto px-1 py-0.5">
            {state.river.length === 0 ? (
              <div className="flex w-full items-center justify-center text-xs text-[#8c7a62]">
                River is empty — click "Deal 6 River" to begin the Deal Phase.
              </div>
            ) : (
              state.river.map((card) => {
                const def = getSoulDef(card.cardId);
                const isInspected = selectedRiverUid === card.uid;

                return (
                  <div
                    key={card.uid}
                    onClick={() =>
                      setSelectedRiverUid((prev) => (prev === card.uid ? null : card.uid))
                    }
                    className={`relative h-full max-h-44 aspect-[375/525] shrink-0 cursor-pointer rounded-lg transition-transform ${
                      isInspected
                        ? '-translate-y-1 ring-2 ring-amber-400 shadow-xl'
                        : card.selected
                        ? 'ring-2 ring-emerald-400 shadow-lg'
                        : 'hover:-translate-y-0.5'
                    }`}
                  >
                    <img
                      src={def.image}
                      alt={`${def.rank} of ${def.suit}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-lg object-cover shadow"
                    />

                    {/* Marked Used Check */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleRiverSelect(card.uid);
                      }}
                      className={`absolute left-1 top-1 rounded p-0.5 shadow ${
                        card.selected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-black/65 text-[#e6d8c3] hover:bg-black/90'
                      }`}
                      title="Mark card as Used for Ability"
                    >
                      {card.selected ? (
                        <CheckSquare className="h-3.5 w-3.5" />
                      ) : (
                        <Square className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {/* Effective Value/Suit Badge when modified */}
                    {card.tokens.length > 0 && (
                      <div className="absolute right-1 top-1">{renderSuitBadge(card)}</div>
                    )}

                    {/* Attached Tokens Overlay */}
                    {card.tokens.length > 0 && (
                      <div className="absolute inset-x-1 bottom-1 flex flex-wrap justify-center gap-0.5 rounded bg-black/75 p-0.5">
                        {card.tokens.map((tk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveTokenFromRiverCard(card.uid, idx, tokenSourcePlayer);
                            }}
                            title="Click to remove token"
                          >
                            <TokenIcon type={tk} size={18} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* River Card Manipulation Strip (Appears cleanly in footer when a River card is clicked!) */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#33281f] bg-[#130f0d] px-2.5 py-1 shrink-0 min-h-[34px]">
            {selectedRiverCard ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap">
                    {getSoulDef(selectedRiverCard.cardId).rank}{' '}
                    {SUIT_GLYPHS[getSoulDef(selectedRiverCard.cardId).suit]}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setTokenSourcePlayer((v) => !v)}
                    className="rounded bg-[#261e18] px-1.5 py-0.5 text-[10px] font-medium text-[#cbbba2] hover:bg-[#352a21] whitespace-nowrap"
                    title="Toggle whether applying/removing tokens uses Active Player's stash or Supply"
                  >
                    {tokenSourcePlayer
                      ? `From ${viewedPlayer.characterId.toUpperCase()} Stash`
                      : 'From Supply'}
                  </button>
                  <div className="flex items-center gap-1">
                    {TOKEN_TYPES.map((tk) => {
                      const count = viewedPlayer.tokens[tk] ?? 0;
                      const disabled = tokenSourcePlayer && count <= 0;
                      return (
                        <button
                          key={tk}
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            onApplyTokenToRiverCard(selectedRiverCard.uid, tk, tokenSourcePlayer)
                          }
                          className="relative rounded-full transition-transform hover:scale-110 disabled:opacity-25"
                          title={`Add ${tk} token`}
                        >
                          <TokenIcon type={tk} size={20} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[10.5px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onSwapRiverWithDeckTop(selectedRiverCard.uid)}
                    className="flex items-center gap-1 rounded bg-[#2e241d] px-2 py-0.5 text-amber-200 hover:bg-[#3d3027]"
                    title="Discard this card and replace with top card of Soul Deck"
                  >
                    <ArrowRightLeft className="h-3 w-3" />
                    <span>Swap Top</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveRiverCard(selectedRiverCard.uid, 'discardPile');
                      setSelectedRiverUid(null);
                    }}
                    className="rounded bg-emerald-900/70 px-2 py-0.5 text-emerald-100 hover:bg-emerald-800"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveRiverCard(selectedRiverCard.uid, 'lostPile');
                      setSelectedRiverUid(null);
                    }}
                    className="rounded bg-red-900/70 px-2 py-0.5 text-red-100 hover:bg-red-800"
                  >
                    Lost
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveRiverCard(selectedRiverCard.uid, 'hand');
                      setSelectedRiverUid(null);
                    }}
                    className="rounded bg-[#2b221b] px-2 py-0.5 text-[#f3ece0] hover:bg-[#3a2d24]"
                  >
                    Hand
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveRiverCard(selectedRiverCard.uid, 'gate');
                      setSelectedRiverUid(null);
                    }}
                    className="rounded bg-[#2b221b] px-2 py-0.5 text-[#f3ece0] hover:bg-[#3a2d24]"
                  >
                    Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveRiverCard(selectedRiverCard.uid, 'soulDeckTop');
                      setSelectedRiverUid(null);
                    }}
                    className="rounded bg-[#2b221b] px-2 py-0.5 text-[#cbbba2] hover:bg-[#3a2d24]"
                  >
                    Deck Top
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspect({
                        type: 'soul',
                        card: selectedRiverCard,
                        location: 'In The River',
                      })
                    }
                    className="rounded bg-[#2b221b] p-1 text-[#cbbba2] hover:text-white"
                    title="Zoom card"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                </div>
              </>
            ) : (
              <span className="text-[11px] text-[#8c7a62]">
                Tap any River card to attach Suit / +-1 tokens, swap with deck, or move to Discard /
                Lost. Tap the checkbox on cards to mark your poker hand.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
