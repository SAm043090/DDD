import React, { useMemo, useState } from 'react';
import {
  ALL_CHARACTERS,
  ALL_GATE_BOSSES,
  ALL_MINIONS,
  KEYWORDS_REF,
  PHASES_REF,
} from '../data/cards';
import { CardInstance, GameState, InspectTarget } from '../types/game';
import { getSoulDef } from '../utils/gameFactory';
import { buildSaveSummary, SaveSlot } from '../utils/storage';
import { TokenIcon } from './TokenIcon';
import {
  X,
  Search,
  Shuffle,
  Copy,
  Check,
  Users,
  Globe,
  RotateCw,
  ArrowRight,
  Save,
  Download,
  Upload,
  Trash2,
  HardDrive,
} from 'lucide-react';

/* 1. INSPECT / ZOOM MODAL */
interface InspectModalProps {
  target: InspectTarget | null;
  state: GameState;
  onClose: () => void;
}

export const InspectModal: React.FC<InspectModalProps> = ({ target, state, onClose }) => {
  if (!target) return null;

  let imgSrc = '';
  let title = '';
  let subtitle = '';
  let isLandscape = false;

  if (target.type === 'soul') {
    const def = getSoulDef(target.card.cardId);
    imgSrc = def.image;
    title = `${def.rank} of ${def.suit.toUpperCase()}`;
    subtitle = `${def.alignment.toUpperCase()} · ${target.location}`;
  } else if (target.type === 'minion') {
    const def = ALL_MINIONS.find((m) => m.id === target.minionId)!;
    imgSrc = def.image;
    title = def.name;
    subtitle = `${def.type} · ${def.hp} HP`;
    isLandscape = true;
  } else if (target.type === 'gateBoss') {
    const def = ALL_GATE_BOSSES.find((g) => g.id === target.gateBossId)!;
    imgSrc = target.flippedToBoss ? def.bossImage : def.gateImage;
    title = target.flippedToBoss ? def.bossName : def.gateName;
    subtitle = target.flippedToBoss
      ? `Boss · ${def.bossHp} HP · Minion Req ${def.minionReq}`
      : `Gate Level ${def.level} · Minion Req ${def.minionReq}`;
    isLandscape = true;
  } else if (target.type === 'character') {
    const p = state.players[target.playerIndex];
    const def = ALL_CHARACTERS.find((c) => c.id === p.characterId)!;
    imgSrc = p.side === 'radiant' ? def.radiantImage : def.infernalImage;
    title = `${def.name} — ${p.side === 'radiant' ? def.radiantTitle : def.infernalTitle}`;
    subtitle = `${p.side.toUpperCase()} · ${def.maxHp} HP`;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="flex flex-col items-center gap-3 rounded-xl border border-[#4a3b2c] bg-[#1a1512] p-4 shadow-2xl max-w-[92vw] max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-base font-bold text-[#f3ece0]">{title}</h3>
            <p className="text-xs text-[#b5a389]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2b221c] p-2 text-[#e6d8c3] hover:bg-[#3a2e26]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <img
          src={imgSrc}
          alt={title}
          referrerPolicy="no-referrer"
          className={`rounded-lg shadow-xl object-contain ${
            isLandscape ? 'max-h-[72dvh] w-auto max-w-[85vw]' : 'max-h-[74dvh] w-auto'
          }`}
        />
      </div>
    </div>
  );
};

/* 2. PILE BROWSER MODAL */
export type PileKind = 'soulDeck' | 'discardPile' | 'lostPile' | 'minionDiscard' | 'minionDeck';

interface PileBrowserModalProps {
  pile: PileKind | null;
  state: GameState;
  onClose: () => void;
  onMoveSoulCard: (
    from: 'soulDeck' | 'discardPile' | 'lostPile',
    cardUid: string,
    to: 'hand' | 'bank' | 'river' | 'gate' | 'discardPile' | 'lostPile' | 'soulDeckTop' | 'soulDeckBottom'
  ) => void;
  onShufflePile: (pile: 'soulDeck' | 'lostPile' | 'minionDeck') => void;
  onMoveMinionFromDiscard: (minionId: string, idx: number, to: 'play' | 'deckTop' | 'deckShuffle') => void;
}

export const PileBrowserModal: React.FC<PileBrowserModalProps> = ({
  pile,
  state,
  onClose,
  onMoveSoulCard,
  onShufflePile,
  onMoveMinionFromDiscard,
}) => {
  const [filter, setFilter] = useState<'all' | 'radiant' | 'infernal' | 'face' | 'hearts' | 'diamonds' | 'clubs' | 'spades'>('all');
  const [query, setQuery] = useState('');

  const soulCards = useMemo(() => {
    if (!pile || pile === 'minionDiscard' || pile === 'minionDeck') return [];
    const list = state[pile];
    return list.filter((c) => {
      const def = getSoulDef(c.cardId);
      if (filter === 'radiant' && def.alignment !== 'radiant') return false;
      if (filter === 'infernal' && def.alignment !== 'infernal') return false;
      if (filter === 'face' && def.value < 11) return false;
      if (
        (filter === 'hearts' || filter === 'diamonds' || filter === 'clubs' || filter === 'spades') &&
        def.suit !== filter
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        const text = `${def.rank} ${def.suit} ${def.actionText}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [pile, state, filter, query]);

  if (!pile) return null;

  const titles: Record<PileKind, string> = {
    soulDeck: `Soul Deck (${state.soulDeck.length} cards)`,
    discardPile: `Discard Pile (${state.discardPile.length} cards)`,
    lostPile: `Lost Pile (${state.lostPile.length} cards)`,
    minionDiscard: `Minion Discard (${state.minionDiscard.length} cards)`,
    minionDeck: `Minion Deck (${state.minionDeck.length} cards)`,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="flex h-[84dvh] w-full max-w-5xl flex-col rounded-xl border border-[#4a3b2c] bg-[#191411] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#342920] pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#f3ece0]">{titles[pile]}</h3>
            <p className="text-xs text-[#a8957a]">
              {pile === 'soulDeck' || pile === 'minionDeck'
                ? 'Top of deck is listed first. Remember to shuffle after searching if rules require.'
                : 'Select any card to move it anywhere on the table.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(pile === 'soulDeck' || pile === 'lostPile' || pile === 'minionDeck') && (
              <button
                type="button"
                onClick={() => onShufflePile(pile)}
                className="flex items-center gap-1.5 rounded-lg bg-[#2e241d] px-3 py-1.5 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027]"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle Pile</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#2e241d] p-2 text-[#f3ece0] hover:bg-[#3d3027]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filters for Soul piles */}
        {pile !== 'minionDiscard' && pile !== 'minionDeck' && (
          <div className="my-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#110e0c] p-1">
              {(
                [
                  ['all', 'All'],
                  ['radiant', 'Radiant'],
                  ['infernal', 'Infernal'],
                  ['face', 'Face (J-A)'],
                  ['hearts', '♥ Hearts'],
                  ['diamonds', '♦ Diamonds'],
                  ['clubs', '♣ Clubs'],
                  ['spades', '♠ Spades'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === key
                      ? 'bg-amber-700 text-amber-50'
                      : 'text-[#b5a389] hover:text-[#f3ece0]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c7a62]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter rank or text..."
                className="rounded-lg border border-[#382d23] bg-[#110e0c] py-1.5 pl-8 pr-3 text-xs text-[#f3ece0] placeholder:text-[#7a6953] focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {pile === 'minionDiscard' || pile === 'minionDeck' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {state[pile].map((mId, idx) => {
                const def = ALL_MINIONS.find((m) => m.id === mId)!;
                return (
                  <div
                    key={`${mId}_${idx}`}
                    className="flex flex-col gap-2 rounded-lg border border-[#342920] bg-[#211b17] p-2"
                  >
                    <img
                      src={def.image}
                      alt={def.name}
                      referrerPolicy="no-referrer"
                      className="w-full rounded object-contain"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {pile === 'minionDiscard' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onMoveMinionFromDiscard(mId, idx, 'play')}
                            className="flex-1 rounded bg-amber-700 px-2 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                          >
                            Put into Play
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveMinionFromDiscard(mId, idx, 'deckTop')}
                            className="rounded bg-[#2f261f] px-2 py-1 text-xs text-[#e6d8c3] hover:bg-[#3d3128]"
                          >
                            Deck Top
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            // Remove from minionDeck and put in play or discard
                            onMoveMinionFromDiscard(mId, idx, 'play');
                          }}
                          className="flex-1 rounded bg-amber-700 px-2 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                        >
                          Put into Play
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {state[pile].length === 0 && (
                <p className="col-span-full py-12 text-center text-sm text-[#8c7a62]">
                  This pile is empty.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {soulCards.map((card, idx) => {
                const def = getSoulDef(card.cardId);
                return (
                  <div
                    key={card.uid}
                    className="flex flex-col gap-1.5 rounded-lg border border-[#342920] bg-[#211b17] p-1.5"
                  >
                    <div className="relative">
                      <img
                        src={def.image}
                        alt={`${def.rank} of ${def.suit}`}
                        referrerPolicy="no-referrer"
                        className="w-full rounded shadow"
                      />
                      {idx === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          TOP
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs sm:text-[10px] font-semibold">
                      <button
                        type="button"
                        onClick={() => onMoveSoulCard(pile, card.uid, 'hand')}
                        className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-amber-700"
                      >
                        Hand
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSoulCard(pile, card.uid, 'bank')}
                        className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-amber-700"
                      >
                        Bank
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSoulCard(pile, card.uid, 'river')}
                        className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-amber-700"
                      >
                        River
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSoulCard(pile, card.uid, 'gate')}
                        className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-amber-700"
                      >
                        Gate
                      </button>
                      {pile !== 'discardPile' && (
                        <button
                          type="button"
                          onClick={() => onMoveSoulCard(pile, card.uid, 'discardPile')}
                          className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-emerald-700"
                        >
                          Discard
                        </button>
                      )}
                      {pile !== 'lostPile' && (
                        <button
                          type="button"
                          onClick={() => onMoveSoulCard(pile, card.uid, 'lostPile')}
                          className="rounded bg-[#2f261f] py-2 sm:py-1 text-[#f3ece0] hover:bg-red-800"
                        >
                          Lost
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onMoveSoulCard(pile, card.uid, 'soulDeckTop')}
                        className="col-span-2 rounded bg-[#2a211b] py-2 sm:py-1 text-[#cbbba2] hover:bg-[#3a2e26]"
                      >
                        Deck Top
                      </button>
                    </div>
                  </div>
                );
              })}
              {soulCards.length === 0 && (
                <p className="col-span-full py-12 text-center text-sm text-[#8c7a62]">
                  No cards match this filter.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. REVEALED CARDS TRAY MODAL (FOR BANK X / GATE X / TAMPER X) */
interface RevealedTrayModalProps {
  cards: CardInstance[];
  river: CardInstance[];
  onMoveRevealed: (
    cardUid: string,
    to: 'hand' | 'bank' | 'gate' | 'riverAdd' | 'discardPile' | 'lostPile' | 'soulDeckTop',
    replaceRiverUid?: string
  ) => void;
  onDiscardAllRevealed: () => void;
  onClose: () => void;
}

export const RevealedTrayModal: React.FC<RevealedTrayModalProps> = ({
  cards,
  river,
  onMoveRevealed,
  onDiscardAllRevealed,
  onClose,
}) => {
  const [replacingCardUid, setReplacingCardUid] = useState<string | null>(null);

  if (cards.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col rounded-xl border border-amber-700/60 bg-[#1a1512] p-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#342920] pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-amber-200">
              Revealed Cards ({cards.length})
            </h3>
            <p className="text-xs text-[#b5a389]">
              Send each card to Bank, Gate, replace a River card (Tamper), Hand, Discard, or Lost.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDiscardAllRevealed}
              className="rounded-lg bg-[#2e241d] px-3 py-1.5 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027]"
            >
              Discard Remaining & Close
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#2e241d] p-2 text-[#f3ece0] hover:bg-[#3d3027]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-3 sm:gap-4 overflow-y-auto pb-2">
          {cards.map((card) => {
            const def = getSoulDef(card.cardId);
            const isReplacing = replacingCardUid === card.uid;

            return (
              <div
                key={card.uid}
                className="flex w-[calc(50%-0.375rem)] sm:w-44 flex-col gap-2 rounded-lg border border-[#3d3025] bg-[#221b17] p-2"
              >
                <img
                  src={def.image}
                  alt={`${def.rank} of ${def.suit}`}
                  referrerPolicy="no-referrer"
                  className="w-full rounded shadow-md"
                />
                {!isReplacing ? (
                  <div className="grid grid-cols-2 gap-1.5 text-xs sm:text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'bank')}
                      className="rounded bg-amber-800 py-2.5 sm:py-1.5 text-amber-50 hover:bg-amber-700"
                    >
                      Bank
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'gate')}
                      className="rounded bg-amber-800 py-2.5 sm:py-1.5 text-amber-50 hover:bg-amber-700"
                    >
                      Gate
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplacingCardUid(card.uid)}
                      disabled={river.length === 0}
                      className="col-span-2 rounded bg-[#362b22] py-2.5 sm:py-1.5 text-[#f3ece0] hover:bg-[#47382c] disabled:opacity-40"
                    >
                      Replace River Card
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'hand')}
                      className="rounded bg-[#2b221c] py-2 sm:py-1 text-[#e6d8c3] hover:bg-[#3a2e26]"
                    >
                      Hand
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'riverAdd')}
                      className="rounded bg-[#2b221c] py-2 sm:py-1 text-[#e6d8c3] hover:bg-[#3a2e26]"
                    >
                      Add River
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'discardPile')}
                      className="rounded bg-[#2b221c] py-2 sm:py-1 text-emerald-300 hover:bg-emerald-900/50"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'lostPile')}
                      className="rounded bg-[#2b221c] py-2 sm:py-1 text-red-300 hover:bg-red-900/50"
                    >
                      Lost
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveRevealed(card.uid, 'soulDeckTop')}
                      className="col-span-2 rounded bg-[#231b16] py-2 sm:py-1 text-[#b5a389] hover:bg-[#322720]"
                    >
                      Return to Deck Top
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-amber-300">
                      Pick River card to replace:
                    </p>
                    <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto">
                      {river.map((rc) => {
                        const rdef = getSoulDef(rc.cardId);
                        return (
                          <button
                            key={rc.uid}
                            type="button"
                            onClick={() => {
                              onMoveRevealed(card.uid, 'riverAdd', rc.uid);
                              setReplacingCardUid(null);
                            }}
                            className="rounded bg-[#362b22] px-1.5 py-1 text-[11px] font-bold text-[#f3ece0] hover:bg-amber-700"
                          >
                            {rdef.rank} {rdef.suit[0].toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplacingCardUid(null)}
                      className="w-full rounded bg-[#2b221c] py-1 text-[11px] text-[#b5a389]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* 4. RULES & KEYWORDS REFERENCE MODAL */
interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReferenceModal: React.FC<ReferenceModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'phases' | 'keywords' | 'rules'>('phases');
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-xl border border-[#4a3b2c] bg-[#191411] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#342920] pb-3">
          <h3 className="font-display text-lg font-bold text-[#f3ece0]">
            Drawing Dead — Rules & Reference
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2e241d] p-2 text-[#f3ece0] hover:bg-[#3d3027]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-3 flex items-center gap-1 rounded-lg bg-[#110e0c] p-1 self-start">
          {(
            [
              ['phases', 'Turn Phases'],
              ['keywords', 'Keywords'],
              ['rules', 'Suits, Defeat & Level Up'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === id ? 'bg-amber-700 text-amber-50' : 'text-[#b5a389] hover:text-[#f3ece0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-sm text-[#e3d7c3]">
          {tab === 'phases' &&
            PHASES_REF.map((p) => (
              <div key={p.step} className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-display text-sm font-bold text-amber-300">
                  {p.step}. {p.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#d4c4ab]">{p.summary}</p>
              </div>
            ))}

          {tab === 'keywords' &&
            KEYWORDS_REF.map((k) => (
              <div key={k.term} className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-bold text-xs tracking-wide text-amber-300">{k.term}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#d4c4ab]">{k.desc}</p>
              </div>
            ))}

          {tab === 'rules' && (
            <div className="space-y-3 text-xs leading-relaxed text-[#d4c4ab]">
              <div className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-bold text-amber-300 mb-1">Suits & Values</div>
                <p>
                  <strong>RADIANT:</strong> Hearts (♥) & Diamonds (♦).{' '}
                  <strong>INFERNAL:</strong> Clubs (♣) & Spades (♠). Values run 2–10, J=11, Q=12,
                  K=13, A=14. Face cards are J, Q, K, and Ace.
                </p>
              </div>
              <div className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-bold text-amber-300 mb-1">Character Defeat</div>
                <p>
                  At the end of any phase, if damage ≥ Health: on <strong>Radiant side</strong>,
                  Shred 6 cards to the Lost Pile, flip to <strong>Infernal side</strong>, and remove
                  all damage. If already on <strong>Infernal side</strong>, the game is lost!
                </p>
              </div>
              <div className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-bold text-amber-300 mb-1">Penance Token</div>
                <p>
                  When activating an Ability Card, place your Penance token on it. If it already has
                  your Penance token from last turn, pay Penance first: <strong>SHRED 2 and Take 1 💥</strong>.
                </p>
              </div>
              <div className="rounded-lg border border-[#32271e] bg-[#211a16] p-3">
                <div className="font-bold text-amber-300 mb-1">Leveling Up</div>
                <p>
                  Defeating Boss 1 unlocks your Level 2 Upgrade (choose Side A or Side B for Abilities
                  1 & 2). Defeating Boss 2 unlocks your Level 3 Upgrade (Abilities 3 & 4).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 5. ONLINE ROOM SYNC MODAL */
interface OnlineRoomModalProps {
  open: boolean;
  roomCode: string | null;
  connected: boolean;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const OnlineRoomModal: React.FC<OnlineRoomModalProps> = ({
  open,
  roomCode,
  connected,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onClose,
}) => {
  const [joinInput, setJoinInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareUrl = roomCode ? `${window.location.origin}?room=${roomCode}` : '';

  const handleCopy = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#4a3b2c] bg-[#191411] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#342920] pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-lg font-bold text-[#f3ece0]">Online Co-op Room</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2e241d] p-1.5 text-[#f3ece0] hover:bg-[#3d3027]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          {roomCode ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-amber-800/50 bg-[#221b17] p-3">
                <div className="text-xs text-[#b5a389]">Active Room Code</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-mono-num text-2xl font-bold tracking-widest text-amber-300">
                    {roomCode}
                  </span>
                  <span className="text-xs font-medium text-emerald-400">
                    {connected ? 'Live Sync Active' : 'Connecting...'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 rounded-lg border border-[#382d23] bg-[#110e0c] px-3 py-2 text-xs text-[#d4c4ab]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onLeaveRoom}
                className="w-full rounded-lg border border-red-900/60 bg-red-950/40 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/50"
              >
                Disconnect From Room
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#b5a389]">
                Host a shared table to sync cards, tokens, River, Minions, and Gates in real time
                with a second player on another browser or tablet.
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setErr(null);
                  try {
                    await onCreateRoom();
                  } catch {
                    setErr('Failed to create room.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                <Users className="h-4 w-4" />
                <span>Host Current Table Online</span>
              </button>

              <div className="border-t border-[#342920] pt-4">
                <label className="block text-xs font-medium text-[#d4c4ab] mb-1.5">
                  Or Join Existing Room
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                    placeholder="ROOM CODE"
                    className="flex-1 rounded-lg border border-[#382d23] bg-[#110e0c] px-3 py-2 font-mono-num text-sm uppercase tracking-wider text-[#f3ece0] focus:border-amber-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy || joinInput.trim().length < 3}
                    onClick={async () => {
                      setBusy(true);
                      setErr(null);
                      try {
                        await onJoinRoom(joinInput.trim());
                        onClose();
                      } catch {
                        setErr('Room not found.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg bg-[#2e241d] px-4 py-2 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027] disabled:opacity-40"
                  >
                    <span>Join</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {err && <p className="text-xs text-red-400">{err}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 6. DEVICE SAVE & LOAD MODAL */
interface SaveLoadModalProps {
  open: boolean;
  currentState: GameState | null;
  lastSavedAt: string | null;
  slots: SaveSlot[];
  onQuickSave: () => void;
  onSaveNewSlot: (name: string) => void;
  onLoadSlot: (slot: SaveSlot) => void;
  onOverwriteSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onExportFile: () => void;
  onImportFile: (file: File) => Promise<boolean>;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  open,
  currentState,
  lastSavedAt,
  slots,
  onQuickSave,
  onSaveNewSlot,
  onLoadSlot,
  onOverwriteSlot,
  onDeleteSlot,
  onExportFile,
  onImportFile,
  onClose,
}) => {
  const [slotName, setSlotName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  if (!open) return null;

  const defaultLabel = currentState ? buildSaveSummary(currentState) : '';

  const formatSavedDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-xl flex-col rounded-xl border border-[#4a3b2c] bg-[#191411] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#342920] pb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-lg font-bold text-[#f3ece0]">
              Device Saves & Backup
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2e241d] p-1.5 text-[#f3ece0] hover:bg-[#3d3027]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1 text-sm">
          {/* Quick Auto-Save & File Backup */}
          <div className="rounded-lg border border-[#342920] bg-[#211a16] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#f3ece0]">
                  Automatic Device Storage
                </div>
                <div className="text-[11px] text-[#a8957a]">
                  {lastSavedAt
                    ? `Last saved on this browser: ${formatSavedDate(lastSavedAt)}`
                    : 'Progress auto-saves on every move and resumes automatically.'}
                </div>
              </div>
              {currentState && (
                <button
                  type="button"
                  onClick={() => {
                    onQuickSave();
                    setJustSaved(true);
                    setTimeout(() => setJustSaved(false), 1800);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                >
                  {justSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{justSaved ? 'Saved' : 'Save Now'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#32271e] pt-2.5">
              {currentState && (
                <button
                  type="button"
                  onClick={onExportFile}
                  className="flex items-center gap-1.5 rounded-lg bg-[#2e241d] px-3 py-1.5 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027]"
                >
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                  <span>Download Save File (.json)</span>
                </button>
              )}

              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2e241d] px-3 py-1.5 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027]">
                <Upload className="h-3.5 w-3.5 text-emerald-300" />
                <span>Import Save File (.json)</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setImportError(null);
                    const ok = await onImportFile(file);
                    if (!ok) {
                      setImportError('Invalid Drawing Dead save file.');
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {importError && <p className="text-xs text-red-400">{importError}</p>}
          </div>

          {/* Save New Named Slot */}
          {currentState && (
            <div className="rounded-lg border border-[#342920] bg-[#16120f] p-3 space-y-2">
              <label className="block text-xs font-bold text-[#e6d8c3]">
                Save Current Game to a New Slot
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={slotName}
                  onChange={(e) => setSlotName(e.target.value)}
                  placeholder={defaultLabel}
                  className="flex-1 rounded-lg border border-[#382d23] bg-[#110e0c] px-3 py-1.5 text-xs text-[#f3ece0] placeholder:text-[#7a6953] focus:border-amber-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSaveNewSlot(slotName || defaultLabel);
                    setSlotName('');
                  }}
                  className="rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  Save Slot
                </button>
              </div>
            </div>
          )}

          {/* Saved Slots List */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-[#a8957a]">
              Saved Games on This Device ({slots.length})
            </div>
            {slots.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#342920] py-6 text-center text-xs text-[#8c7a62]">
                No named save slots yet. Use "Save Slot" above to store checkpoints.
              </p>
            ) : (
              slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#342920] bg-[#211a16] p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-[#f3ece0]">{slot.name}</div>
                    <div className="text-[11px] text-[#a8957a]">
                      {slot.summary} · {formatSavedDate(slot.savedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSlot(slot);
                        onClose();
                      }}
                      className="rounded bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600"
                    >
                      Load
                    </button>
                    {currentState && (
                      <button
                        type="button"
                        onClick={() => onOverwriteSlot(slot.id)}
                        className="rounded bg-[#2e241d] px-2 py-1 text-[11px] font-semibold text-[#e6d8c3] hover:bg-[#3d3027]"
                        title="Overwrite this slot with current game"
                      >
                        Overwrite
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSlot(slot.id)}
                      className="rounded bg-red-950/80 p-1 text-red-200 hover:bg-red-900"
                      title="Delete saved slot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

