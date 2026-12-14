import {
  ALL_GATE_BOSSES,
  ALL_MINIONS,
  ALL_SOUL_CARDS,
  DIFFICULTY_LEVELS,
  Difficulty,
  SoulCardDef,
  Suit,
  TokenType,
} from '../data/cards';
import {
  CardInstance,
  EnemyInstance,
  GameState,
  GateBossInstance,
  PlayerState,
  VariantsConfig,
} from '../types/game';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getSoulDef(cardId: string): SoulCardDef {
  return ALL_SOUL_CARDS.find((c) => c.id === cardId) ?? ALL_SOUL_CARDS[0];
}

export function getEffectiveSuit(card: CardInstance): Suit {
  const suitTokens = card.tokens.filter(
    (t): t is 'diamond' | 'heart' | 'club' | 'spade' =>
      t === 'diamond' || t === 'heart' || t === 'club' || t === 'spade'
  );
  if (suitTokens.length > 0) {
    const last = suitTokens[suitTokens.length - 1];
    const map: Record<'diamond' | 'heart' | 'club' | 'spade', Suit> = {
      diamond: 'diamonds',
      heart: 'hearts',
      club: 'clubs',
      spade: 'spades',
    };
    return map[last];
  }
  return getSoulDef(card.cardId).suit;
}

export function getEffectiveValue(card: CardInstance): number {
  const base = getSoulDef(card.cardId).value;
  const delta = card.tokens.reduce((sum, t) => {
    if (t === 'plus1') return sum + 1;
    if (t === 'minus1') return sum - 1;
    return sum;
  }, 0);
  return base + delta;
}

export function formatValueLabel(val: number): string {
  if (val === 14) return 'A';
  if (val === 13) return 'K';
  if (val === 12) return 'Q';
  if (val === 11) return 'J';
  return String(val);
}

export function emptyTokens(): Record<TokenType, number> {
  return {
    diamond: 0,
    heart: 0,
    club: 0,
    spade: 0,
    plus1: 0,
    minus1: 0,
  };
}

export function createPlayerState(
  playerIndex: 0 | 1,
  characterId: 'trench' | 'wren' | 'ferhity' | 'rime'
): PlayerState {
  return {
    playerIndex,
    characterId,
    side: 'radiant',
    damage: 0,
    hand: [],
    bank: [],
    tokens: emptyTokens(),
    penanceOnAbility: null,
    penanceFlipped: false,
    abilityPlusMinusTokens: { 1: 0, 2: 0, 3: 0, 4: 0 },
    lvl2Upgrade: 'none',
    lvl3Upgrade: 'none',
    specialUsed: false,
  };
}

export function createNewGame(options: {
  playerCount: 1 | 2;
  characters: ('trench' | 'wren' | 'ferhity' | 'rime')[];
  difficulty: Difficulty;
  variants: VariantsConfig;
  customGateIds?: [string, string, string];
}): GameState {
  const soulDeck: CardInstance[] = shuffle(ALL_SOUL_CARDS).map((c) => ({
    uid: uid('sc'),
    cardId: c.id,
    tokens: [],
    selected: false,
  }));

  const minionDeck = shuffle(ALL_MINIONS.map((m) => m.id));

  let chosenGates: GateBossInstance[] = [];
  if (options.customGateIds) {
    chosenGates = options.customGateIds.map((gid) => ({
      uid: uid('gb'),
      gateBossId: gid,
      flippedToBoss: false,
      damage: 0,
      cardsOnGate: [],
      tokens: [],
      defeated: false,
    }));
  } else {
    const levels = DIFFICULTY_LEVELS[options.difficulty];
    const usedIds = new Set<string>();
    chosenGates = levels.map((lvl) => {
      const pool = shuffle(ALL_GATE_BOSSES.filter((g) => g.level === lvl && !usedIds.has(g.id)));
      const pick = pool[0];
      usedIds.add(pick.id);
      return {
        uid: uid('gb'),
        gateBossId: pick.id,
        flippedToBoss: false,
        damage: 0,
        cardsOnGate: [],
        tokens: [],
        defeated: false,
      };
    });
  }

  const firstGateDef = ALL_GATE_BOSSES.find((g) => g.id === chosenGates[0].gateBossId)!;
  const initialMinionCount = firstGateDef.minionReq;
  const activeMinions: EnemyInstance[] = [];
  for (let i = 0; i < initialMinionCount; i++) {
    const mId = minionDeck.shift();
    if (mId) {
      activeMinions.push({
        uid: uid('en'),
        minionId: mId,
        damage: 0,
        tokens: [],
      });
    }
  }

  const players: PlayerState[] = [createPlayerState(0, options.characters[0])];
  if (options.playerCount === 2) {
    players.push(createPlayerState(1, options.characters[1] ?? 'wren'));
  }

  return {
    version: 1,
    gameStarted: true,
    playerCount: options.playerCount,
    difficulty: options.difficulty,
    variants: options.variants,
    turnNumber: 1,
    phase: 'deal',
    activePlayerIndex: 0,
    players,
    soulDeck,
    discardPile: [],
    lostPile: [],
    river: [],
    revealedTray: [],
    minionDeck,
    minionDiscard: [],
    activeMinions,
    gateStack: chosenGates,
    logs: [
      {
        id: uid('log'),
        time: formatTime(),
        text: `Table set (${options.difficulty.toUpperCase()}, ${options.playerCount}P). Gate 1: ${firstGateDef.gateName} (Minion Req: ${firstGateDef.minionReq}).`,
      },
    ],
  };
}

export function formatTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function getActiveGateIndex(gateStack: GateBossInstance[]): number {
  const idx = gateStack.findIndex((g) => !g.defeated);
  return idx === -1 ? gateStack.length - 1 : idx;
}
