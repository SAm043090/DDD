import React, { useState } from 'react';
import { ALL_CHARACTERS, TokenType } from '../data/cards';
import { GameState, InspectTarget } from '../types/game';
import { getSoulDef } from '../utils/gameFactory';
import { AbilityPanel } from './AbilityPanel';
import { TokenIcon } from './TokenIcon';
import {
  RotateCw,
  ZoomIn,
  ArrowLeftRight,
  Plus,
  Minus,
  Send,
} from 'lucide-react';

interface PlayerDockProps {
  state: GameState;
  viewedPlayerIndex: 0 | 1;
  onSelectViewedPlayer: (idx: 0 | 1) => void;
  onSetActivePlayer: (idx: 0 | 1) => void;
  onInspect: (target: InspectTarget) => void;
  // Character & Tokens
  onFlipCharacterSide: (playerIdx: 0 | 1) => void;
  onAdjustPlayerDamage: (playerIdx: 0 | 1, delta: number) => void;
  onClearPlayerDamage: (playerIdx: 0 | 1) => void;
  onAdjustPlayerToken: (playerIdx: 0 | 1, token: TokenType, delta: number) => void;
  onGiveTokenToTeammate: (fromIdx: 0 | 1, token: TokenType) => void;
  // Penance & Upgrades
  onPlacePenance: (playerIdx: 0 | 1, abilityNum: 1 | 2 | 3 | 4 | null) => void;
  onFlipPenance: (playerIdx: 0 | 1) => void;
  onAdjustAbilityToken: (playerIdx: 0 | 1, abilityNum: 1 | 2 | 3 | 4, delta: 1 | -1) => void;
  onSetUpgrade: (playerIdx: 0 | 1, level: 2 | 3, side: 'none' | 'sideA' | 'sideB') => void;
  // Hand & Bank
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

const TOKEN_LIST: TokenType[] = ['diamond', 'heart', 'club', 'spade', 'plus1', 'minus1'];

export const PlayerDock: React.FC<PlayerDockProps> = ({
  state,
  viewedPlayerIndex,
  onSelectViewedPlayer,
  onSetActivePlayer,
  onInspect,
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
  const [selectedHandUid, setSelectedHandUid] = useState<string | null>(null);
  const [selectedBankUid, setSelectedBankUid] = useState<string | null>(null);
  const [tokenTransferMode, setTokenTransferMode] = useState(false);

  const player = state.players[viewedPlayerIndex] ?? state.players[0];
  const pIdx = player.playerIndex;
  const charDef = ALL_CHARACTERS.find((c) => c.id === player.characterId)!;
  const remainingHp = Math.max(0, charDef.maxHp - player.damage);

  const selectedHandCard = player.hand.find((c) => c.uid === selectedHandUid);
  const selectedBankCard = player.bank.find((c) => c.uid === selectedBankUid);

  return (
    <div className="flex flex-col border-t border-[#3d3024] bg-[#16120f]/95 px-2.5 py-2 shrink-0 h-[38dvh] min-h-[250px] max-h-[340px]">
      {/* Top 2P Switcher Bar (only shown in 2P mode, or compact 1P info) */}
      {state.playerCount === 2 && (
        <div className="mb-1.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 rounded-lg bg-[#100d0b] p-0.5">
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
                    setSelectedHandUid(null);
                    setSelectedBankUid(null);
                  }}
                  className={`flex items-center gap-2 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isViewed
                      ? 'bg-amber-800 text-white'
                      : 'text-[#b5a389] hover:text-[#f3ece0]'
                  }`}
                >
                  <span>
                    P{pl.playerIndex + 1}: {cDef.name}
                  </span>
                  <span className="font-mono-num text-[11px] opacity-90">
                    {hpLeft}/{cDef.maxHp}♥
                  </span>
                  {isActive && (
                    <span className="rounded bg-black/35 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-amber-200">
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {pIdx !== state.activePlayerIndex && (
            <button
              type="button"
              onClick={() => onSetActivePlayer(pIdx)}
              className="rounded-md bg-[#2b221b] px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-[#3a2d24]"
            >
              Set P{pIdx + 1} Active Turn
            </button>
          )}
        </div>
      )}

      {/* Main 3-Column Player Station */}
      <div className="grid flex-1 min-h-0 grid-cols-12 gap-2.5">
        {/* LEFT: Character Portrait + Damage + Token Stash (3 cols) */}
        <div className="col-span-3 flex gap-2 rounded-xl border border-[#342920] bg-[#1b1613] p-2 min-h-0">
          {/* Character Card Image */}
          <div className="relative flex w-28 lg:w-32 shrink-0 flex-col justify-between gap-1 min-h-0">
            <div className="relative flex-1 min-h-0 overflow-hidden rounded-lg bg-black/30">
              <img
                src={player.side === 'radiant' ? charDef.radiantImage : charDef.infernalImage}
                alt={charDef.name}
                referrerPolicy="no-referrer"
                onClick={() => onInspect({ type: 'character', playerIndex: pIdx })}
                className="h-full w-full cursor-pointer object-contain"
              />
              <button
                type="button"
                onClick={() => onInspect({ type: 'character', playerIndex: pIdx })}
                className="absolute right-1 top-1 rounded bg-black/70 p-0.5 text-[#f3ece0] hover:bg-black"
                title="Zoom Character Card"
              >
                <ZoomIn className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => onFlipCharacterSide(pIdx)}
              className={`flex items-center justify-center gap-1 rounded py-1 text-[10px] font-bold transition-colors ${
                player.side === 'radiant'
                  ? 'bg-amber-800/80 text-amber-50 hover:bg-amber-700'
                  : 'bg-indigo-950 text-indigo-100 border border-indigo-700/60 hover:bg-indigo-900'
              }`}
              title="Flip between Radiant and Infernal side"
            >
              <RotateCw className="h-2.5 w-2.5" />
              <span>{player.side === 'radiant' ? 'Radiant' : 'Infernal'}</span>
            </button>
          </div>

          {/* HP, Damage & Tokens */}
          <div className="flex flex-1 min-w-0 flex-col justify-between gap-1.5">
            {/* HP & Damage Row */}
            <div className="rounded-lg border border-[#2f251d] bg-[#14100d] p-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#e6d8c3] font-mono-num">
                  ♥ {remainingHp} / {charDef.maxHp}
                </span>
                <span className="flex items-center gap-1 font-mono-num text-red-400">
                  <TokenIcon type={player.damage >= 3 ? 'dmg3' : 'dmg1'} size={14} />
                  {player.damage} dmg
                </span>
              </div>
              <div className="mt-1 grid grid-cols-4 gap-1 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={() => onAdjustPlayerDamage(pIdx, -1)}
                  className="rounded bg-[#2b221b] py-0.5 text-emerald-300 hover:bg-[#3a2d24]"
                  title="Heal 1"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustPlayerDamage(pIdx, 1)}
                  className="rounded bg-red-950/90 py-0.5 text-red-200 hover:bg-red-900"
                  title="Take 1 Damage"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustPlayerDamage(pIdx, 3)}
                  className="rounded bg-red-950/90 py-0.5 text-red-200 hover:bg-red-900"
                  title="Take 3 Damage"
                >
                  +3
                </button>
                <button
                  type="button"
                  onClick={() => onClearPlayerDamage(pIdx)}
                  className="rounded bg-[#2b221b] py-0.5 text-[#cbbba2] hover:bg-[#3a2d24]"
                  title="Clear all damage"
                >
                  0
                </button>
              </div>
            </div>

            {/* Personal Token Stash */}
            <div className="flex-1 min-h-0 flex flex-col justify-between rounded-lg border border-[#2f251d] bg-[#14100d] p-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#a8957a]">
                  Tokens
                </span>
                {state.playerCount === 2 && (
                  <button
                    type="button"
                    onClick={() => setTokenTransferMode((v) => !v)}
                    className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                      tokenTransferMode
                        ? 'bg-sky-700 text-white'
                        : 'bg-[#261e18] text-[#cbbba2] hover:bg-[#342920]'
                    }`}
                    title="Click tokens to give to teammate"
                  >
                    <Send className="h-2.5 w-2.5" />
                    <span>{tokenTransferMode ? 'Giving' : 'Give'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1 my-auto">
                {TOKEN_LIST.map((tk) => {
                  const count = player.tokens[tk] ?? 0;
                  return (
                    <div
                      key={tk}
                      className="flex items-center justify-between rounded bg-[#201914] px-1 py-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (tokenTransferMode && count > 0) {
                            onGiveTokenToTeammate(pIdx, tk);
                          } else {
                            onAdjustPlayerToken(pIdx, tk, -1);
                          }
                        }}
                        className="text-[#a8957a] hover:text-white disabled:opacity-30"
                        disabled={count === 0}
                        title={tokenTransferMode ? 'Give 1 to teammate' : 'Remove 1 token'}
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>

                      <div className="flex items-center gap-0.5">
                        <TokenIcon type={tk} size={15} />
                        <span className="font-mono-num text-[10.5px] font-bold text-[#f3ece0]">
                          {count}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAdjustPlayerToken(pIdx, tk, 1)}
                        className="text-amber-300 hover:text-amber-100"
                        title="Gain 1 token from Supply"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Penance Status */}
              {!state.variants.prettyPenance && (
                <div className="flex items-center justify-between border-t border-[#292019] pt-1 text-[10px]">
                  <div className="flex items-center gap-1 text-[#cbbba2]">
                    <TokenIcon
                      type={player.penanceFlipped ? 'penance_back' : 'penance_front'}
                      size={15}
                    />
                    <span className="truncate">
                      {player.penanceOnAbility
                        ? `On Ability ${player.penanceOnAbility}`
                        : 'With Character'}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {player.penanceOnAbility !== null && (
                      <button
                        type="button"
                        onClick={() => onPlacePenance(pIdx, null)}
                        className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[9.5px] text-[#e6d8c3] hover:bg-[#3a2d24]"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onFlipPenance(pIdx)}
                      className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[9.5px] text-amber-200 hover:bg-[#3a2d24]"
                    >
                      Flip
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CENTER: HAND & BANK (4 cols) */}
        <div className="col-span-4 flex flex-col gap-1.5 rounded-xl border border-[#342920] bg-[#1b1613] p-2 min-h-0">
          <div className="grid flex-1 min-h-0 grid-cols-12 gap-2">
            {/* HAND (7 cols) */}
            <div className="col-span-7 flex flex-col min-h-0 border-r border-[#2e241b] pr-2">
              <div className="flex items-center justify-between pb-1 shrink-0">
                <span className="font-display text-[11px] font-bold text-amber-300">
                  HAND ({player.hand.length})
                </span>
                <span className="text-[10px] text-[#8c7a62]">Tap card to play</span>
              </div>
              <div className="flex flex-1 min-h-0 items-center gap-1.5 overflow-x-auto pb-0.5">
                {player.hand.length === 0 ? (
                  <div className="flex w-full items-center justify-center text-[11px] text-[#756552]">
                    Empty — Draw 3 from Soul Deck
                  </div>
                ) : (
                  player.hand.map((card) => {
                    const def = getSoulDef(card.cardId);
                    const isSel = selectedHandUid === card.uid;
                    return (
                      <div
                        key={card.uid}
                        onClick={() => {
                          setSelectedHandUid(isSel ? null : card.uid);
                          setSelectedBankUid(null);
                        }}
                        className={`relative h-full max-h-36 aspect-[375/525] shrink-0 cursor-pointer rounded-md transition-transform ${
                          isSel ? '-translate-y-1 ring-2 ring-amber-400 shadow-lg' : 'hover:-translate-y-0.5'
                        }`}
                      >
                        <img
                          src={def.image}
                          alt={`${def.rank} of ${def.suit}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-md object-cover"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* BANK (5 cols) */}
            <div className="col-span-5 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-1 shrink-0">
                <span
                  className={`font-display text-[11px] font-bold ${
                    player.bank.length > 3 ? 'text-red-400' : 'text-sky-300'
                  }`}
                >
                  BANK ({player.bank.length}/3)
                </span>
                {player.bank.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onDiscardEntireBank(pIdx)}
                    className="rounded bg-[#2b221b] px-1.5 py-0.5 text-[9.5px] text-[#cbbba2] hover:bg-red-900/70 hover:text-white"
                    title="Discard entire Bank"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-1 min-h-0 items-center gap-1.5 overflow-x-auto pb-0.5">
                {player.bank.length === 0 ? (
                  <div className="flex w-full items-center justify-center text-[11px] text-[#756552]">
                    Bank empty
                  </div>
                ) : (
                  player.bank.map((card) => {
                    const def = getSoulDef(card.cardId);
                    const isSel = selectedBankUid === card.uid;
                    return (
                      <div
                        key={card.uid}
                        onClick={() => {
                          setSelectedBankUid(isSel ? null : card.uid);
                          setSelectedHandUid(null);
                        }}
                        className={`relative h-full max-h-36 aspect-[375/525] shrink-0 cursor-pointer rounded-md transition-transform ${
                          isSel ? '-translate-y-1 ring-2 ring-sky-400 shadow-lg' : 'hover:-translate-y-0.5'
                        }`}
                      >
                        <img
                          src={def.image}
                          alt={`${def.rank} of ${def.suit}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-md object-cover"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Selected Hand or Bank Card Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-[#2f251d] bg-[#130f0d] px-2 py-1 shrink-0 min-h-[30px]">
            {selectedHandCard ? (
              <>
                <span className="text-[10.5px] font-bold text-amber-300">
                  Hand: {getSoulDef(selectedHandCard.cardId).rank}{' '}
                  {getSoulDef(selectedHandCard.cardId).suit.toUpperCase()}
                </span>
                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      onMoveHandCard(pIdx, selectedHandCard.uid, 'river');
                      setSelectedHandUid(null);
                    }}
                    className="rounded bg-amber-700 px-2 py-0.5 text-white hover:bg-amber-600"
                  >
                    + River
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveHandCard(pIdx, selectedHandCard.uid, 'discardPile');
                      setSelectedHandUid(null);
                    }}
                    className="rounded bg-emerald-800 px-2 py-0.5 text-white hover:bg-emerald-700"
                    title="Play for Action and Discard"
                  >
                    Action → Dsc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveHandCard(pIdx, selectedHandCard.uid, 'gate');
                      setSelectedHandUid(null);
                    }}
                    className="rounded bg-[#2e241d] px-2 py-0.5 text-[#f3ece0] hover:bg-[#3d3027]"
                  >
                    → Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveHandCard(pIdx, selectedHandCard.uid, 'bank');
                      setSelectedHandUid(null);
                    }}
                    className="rounded bg-sky-900 px-2 py-0.5 text-sky-100 hover:bg-sky-800"
                  >
                    → Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveHandCard(pIdx, selectedHandCard.uid, 'lostPile');
                      setSelectedHandUid(null);
                    }}
                    className="rounded bg-red-900/70 px-1.5 py-0.5 text-red-100 hover:bg-red-800"
                  >
                    Lost
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspect({ type: 'soul', card: selectedHandCard, location: 'In Hand' })
                    }
                    className="rounded bg-[#2b221b] p-0.5 text-[#cbbba2] hover:text-white"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                </div>
              </>
            ) : selectedBankCard ? (
              <>
                <span className="text-[10.5px] font-bold text-sky-300">
                  Bank: {getSoulDef(selectedBankCard.cardId).rank}{' '}
                  {getSoulDef(selectedBankCard.cardId).suit.toUpperCase()}
                </span>
                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                  {player.hand.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        // Swap with first hand card or prompt? Let's swap with hand[0] or show quick pills
                        onMoveBankCard(pIdx, selectedBankCard.uid, 'hand');
                        setSelectedBankUid(null);
                      }}
                      className="flex items-center gap-0.5 rounded bg-sky-800 px-2 py-0.5 text-white hover:bg-sky-700"
                    >
                      <ArrowLeftRight className="h-2.5 w-2.5" />
                      <span>To Hand</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onMoveBankCard(pIdx, selectedBankCard.uid, 'gate');
                      setSelectedBankUid(null);
                    }}
                    className="rounded bg-[#2e241d] px-2 py-0.5 text-[#f3ece0] hover:bg-[#3d3027]"
                  >
                    → Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveBankCard(pIdx, selectedBankCard.uid, 'discardPile');
                      setSelectedBankUid(null);
                    }}
                    className="rounded bg-emerald-800 px-2 py-0.5 text-white hover:bg-emerald-700"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMoveBankCard(pIdx, selectedBankCard.uid, 'lostPile');
                      setSelectedBankUid(null);
                    }}
                    className="rounded bg-red-900/70 px-2 py-0.5 text-red-100 hover:bg-red-800"
                  >
                    Lost
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspect({ type: 'soul', card: selectedBankCard, location: 'In Bank' })
                    }
                    className="rounded bg-[#2b221b] p-0.5 text-[#cbbba2] hover:text-white"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                </div>
              </>
            ) : (
              <span className="text-[10.5px] text-[#8c7a62]">
                Select a card in Hand or Bank to play, bank, gate, or discard it.
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: 4 TEXT-ONLY ABILITY CARDS + UPGRADES (5 cols) */}
        <div className="col-span-5 min-h-0">
          <AbilityPanel
            player={player}
            prettyPenance={state.variants.prettyPenance}
            onPlacePenance={(abNum) => onPlacePenance(pIdx, abNum)}
            onFlipPenance={() => onFlipPenance(pIdx)}
            onAdjustAbilityToken={(abNum, delta) => onAdjustAbilityToken(pIdx, abNum, delta)}
            onSetUpgrade={(lvl, side) => onSetUpgrade(pIdx, lvl, side)}
          />
        </div>
      </div>
    </div>
  );
};
