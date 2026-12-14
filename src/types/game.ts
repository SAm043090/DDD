import { Difficulty, TokenType } from '../data/cards';

export type Phase = 'deal' | 'enemy' | 'character' | 'cleanup';

export interface CardInstance {
  uid: string;
  cardId: string; // e.g. 'hearts_A', 'clubs_10'
  tokens: TokenType[];
  selected?: boolean;
}

export interface EnemyInstance {
  uid: string;
  minionId: string; // MI001..MI020
  damage: number;
  tokens: TokenType[]; // Haunt tokens or markers
}

export interface GateBossInstance {
  uid: string;
  gateBossId: string; // G001..G012
  flippedToBoss: boolean;
  damage: number;
  cardsOnGate: CardInstance[];
  tokens: TokenType[];
  defeated: boolean;
}

export interface PlayerState {
  playerIndex: 0 | 1;
  characterId: 'trench' | 'wren' | 'ferhity' | 'rime';
  side: 'radiant' | 'infernal';
  damage: number;
  hand: CardInstance[];
  bank: CardInstance[];
  tokens: Record<TokenType, number>;
  penanceOnAbility: 1 | 2 | 3 | 4 | null;
  penanceFlipped: boolean;
  abilityPlusMinusTokens: Record<1 | 2 | 3 | 4, number>;
  lvl2Upgrade: 'none' | 'sideA' | 'sideB';
  lvl3Upgrade: 'none' | 'sideA' | 'sideB';
  specialUsed: boolean;
}

export interface VariantsConfig {
  prettyPenance: boolean;
  shrinkingSoul: boolean;
  harrowingCharity: boolean;
}

export interface LogEntry {
  id: string;
  text: string;
  time: string;
}

export interface GameState {
  version: number;
  gameStarted: boolean;
  playerCount: 1 | 2;
  difficulty: Difficulty;
  variants: VariantsConfig;
  turnNumber: number;
  phase: Phase;
  activePlayerIndex: 0 | 1;
  players: PlayerState[];
  soulDeck: CardInstance[];
  discardPile: CardInstance[];
  lostPile: CardInstance[];
  river: CardInstance[];
  revealedTray: CardInstance[];
  minionDeck: string[];
  minionDiscard: string[];
  activeMinions: EnemyInstance[];
  gateStack: GateBossInstance[];
  logs: LogEntry[];
}

export type InspectTarget =
  | { type: 'soul'; card: CardInstance; location: string }
  | { type: 'minion'; minionId: string; enemyUid?: string }
  | { type: 'gateBoss'; gateBossId: string; flippedToBoss: boolean; gateUid: string }
  | { type: 'character'; playerIndex: 0 | 1 };
