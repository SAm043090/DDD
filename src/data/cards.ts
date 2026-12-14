export type Suit = 'clubs' | 'spades' | 'hearts' | 'diamonds';
export type Alignment = 'radiant' | 'infernal';
export type TokenType = 'diamond' | 'heart' | 'club' | 'spade' | 'plus1' | 'minus1';

export interface SoulCardDef {
  id: string;
  suit: Suit;
  rank: string;
  value: number; // 2..14 (J=11, Q=12, K=13, A=14)
  alignment: Alignment;
  actionText: string;
  image: string;
}

export interface AbilityTier {
  requirement: string;
  effect: string;
}

export interface AbilityCardDef {
  id: string;
  number: 1 | 2 | 3 | 4;
  name: string;
  upgradeLevel: 2 | 3;
  tiers: AbilityTier[];
  special?: string;
}

export interface UpgradeSideDef {
  id: string;
  ability1Text: string;
  ability2Text: string;
  ability1Num: number;
  ability1Name: string;
  ability2Num: number;
  ability2Name: string;
}

export interface LevelUpCardDef {
  level: 2 | 3;
  sideA: UpgradeSideDef;
  sideB: UpgradeSideDef;
}

export interface CharacterDef {
  id: 'trench' | 'wren' | 'ferhity' | 'rime';
  name: string;
  maxHp: number;
  radiantImage: string;
  infernalImage: string;
  radiantTitle: string;
  infernalTitle: string;
  radiantSpecialName: string;
  radiantSpecialText: string;
  infernalSpecialName: string;
  infernalSpecialText: string;
  abilities: AbilityCardDef[];
  upgrades: [LevelUpCardDef, LevelUpCardDef];
}

export interface MinionDef {
  id: string;
  name: string;
  hp: number;
  type: 'DEMON' | 'HUMAN' | 'ANGEL';
  image: string;
}

export interface GateBossDef {
  id: string; // G001..G012
  bossId: string; // BB001..BB012
  level: 1 | 2 | 3;
  minionReq: 1 | 2;
  gateName: string;
  bossName: string;
  bossHp: number;
  unlockRequirement: string;
  gateImage: string;
  bossImage: string;
}

export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard' | 'infernal';

export const DIFFICULTY_LEVELS: Record<Difficulty, [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3]> = {
  peaceful: [1, 1, 2],
  easy: [1, 2, 2],
  normal: [1, 2, 3],
  hard: [2, 2, 3],
  infernal: [2, 3, 3],
};

export const TOKEN_ASSETS: Record<TokenType | 'dmg1' | 'dmg3' | 'penance_front' | 'penance_back', { label: string; image: string }> = {
  diamond: { label: 'Diamond Suit', image: '/assets/tokens/diamond.png' },
  heart: { label: 'Heart Suit', image: '/assets/tokens/heart.png' },
  club: { label: 'Club Suit', image: '/assets/tokens/club.png' },
  spade: { label: 'Spade Suit', image: '/assets/tokens/spade.png' },
  plus1: { label: '+1 Value', image: '/assets/tokens/plus1.png' },
  minus1: { label: '-1 Value', image: '/assets/tokens/minus1.png' },
  dmg1: { label: '1 Damage', image: '/assets/tokens/dmg1.png' },
  dmg3: { label: '3 Damage', image: '/assets/tokens/dmg3.png' },
  penance_front: { label: 'Penance', image: '/assets/tokens/penance_front.png' },
  penance_back: { label: 'Penance (Shred 2 / Take 1)', image: '/assets/tokens/penance_back.png' },
};

export const SOUL_BACK_IMAGE = '/assets/cards/soul/soul_back.jpg';
export const MINION_BACK_IMAGE = '/assets/cards/minions/minion_back.jpg';

const RANKS: { rank: string; value: number; actionText: string }[] = [
  { rank: 'A', value: 14, actionText: 'TAMPER 2. BANK 1 card discarded this way.' },
  { rank: 'K', value: 13, actionText: 'Change Suit to any suit. RECYCLE 3.' },
  { rank: 'Q', value: 12, actionText: 'Deal 2 💥 to any Enemy or heal any Character 2 ♥.' },
  { rank: 'J', value: 11, actionText: '+-1, 2, or 3 card value.' },
  { rank: '10', value: 10, actionText: 'TAMPER 4.' },
  { rank: '9', value: 9, actionText: 'Change suit to any suit.' },
  { rank: '8', value: 8, actionText: 'LOOT 4.' },
  { rank: '7', value: 7, actionText: '+-1 or +-2 card value.' },
  { rank: '6', value: 6, actionText: 'RECYCLE 3.' },
  { rank: '5', value: 5, actionText: 'Deal 1 💥 to any Enemy or heal any Character 1 ♥.' },
  { rank: '4', value: 4, actionText: 'LOOT 3.' },
  { rank: '3', value: 3, actionText: '+-1 Card Value' },
  { rank: '2', value: 2, actionText: 'TAMPER 2.' },
];

const SUITS: { suit: Suit; alignment: Alignment }[] = [
  { suit: 'hearts', alignment: 'radiant' },
  { suit: 'diamonds', alignment: 'radiant' },
  { suit: 'clubs', alignment: 'infernal' },
  { suit: 'spades', alignment: 'infernal' },
];

export const ALL_SOUL_CARDS: SoulCardDef[] = SUITS.flatMap(({ suit, alignment }) =>
  RANKS.map(({ rank, value, actionText }) => ({
    id: `${suit}_${rank}`,
    suit,
    rank,
    value,
    alignment,
    actionText,
    image: `/assets/cards/soul/${suit}_${rank}.jpg`,
  }))
);

export const ALL_MINIONS: MinionDef[] = [
  { id: 'MI001', name: 'STAG', hp: 5, type: 'DEMON', image: '/assets/cards/minions/MI001_stag.jpg' },
  { id: 'MI002', name: 'ACOLYTE', hp: 5, type: 'HUMAN', image: '/assets/cards/minions/MI002_acolyte.jpg' },
  { id: 'MI003', name: 'WARDEN', hp: 5, type: 'ANGEL', image: '/assets/cards/minions/MI003_warden.jpg' },
  { id: 'MI004', name: 'KEYMAKER', hp: 6, type: 'ANGEL', image: '/assets/cards/minions/MI004_keymaker.jpg' },
  { id: 'MI005', name: 'HEISTMASTER', hp: 8, type: 'DEMON', image: '/assets/cards/minions/MI005_heistmaster.jpg' },
  { id: 'MI006', name: 'DEVOTEE', hp: 5, type: 'HUMAN', image: '/assets/cards/minions/MI006_devotee.jpg' },
  { id: 'MI007', name: 'GHOUL', hp: 3, type: 'DEMON', image: '/assets/cards/minions/MI007_ghoul.jpg' },
  { id: 'MI008', name: 'CHERUB', hp: 5, type: 'ANGEL', image: '/assets/cards/minions/MI008_cherub.jpg' },
  { id: 'MI009', name: 'TYCOON', hp: 7, type: 'HUMAN', image: '/assets/cards/minions/MI009_tycoon.jpg' },
  { id: 'MI010', name: 'NIGHTMARE', hp: 6, type: 'DEMON', image: '/assets/cards/minions/MI010_nightmare.jpg' },
  { id: 'MI011', name: 'RATTLER', hp: 5, type: 'DEMON', image: '/assets/cards/minions/MI011_rattler.jpg' },
  { id: 'MI012', name: 'WRANGLER', hp: 6, type: 'HUMAN', image: '/assets/cards/minions/MI012_wrangler.jpg' },
  { id: 'MI013', name: 'OSPREY', hp: 5, type: 'ANGEL', image: '/assets/cards/minions/MI013_osprey.jpg' },
  { id: 'MI014', name: 'QUICKDRAW', hp: 4, type: 'HUMAN', image: '/assets/cards/minions/MI014_quickdraw.jpg' },
  { id: 'MI015', name: 'DUSTER', hp: 5, type: 'DEMON', image: '/assets/cards/minions/MI015_duster.jpg' },
  { id: 'MI016', name: 'GATEKEEPER', hp: 6, type: 'ANGEL', image: '/assets/cards/minions/MI016_gatekeeper.jpg' },
  { id: 'MI017', name: 'SURGEON', hp: 5, type: 'HUMAN', image: '/assets/cards/minions/MI017_surgeon.jpg' },
  { id: 'MI018', name: 'CONDUCTOR', hp: 6, type: 'DEMON', image: '/assets/cards/minions/MI018_conductor.jpg' },
  { id: 'MI019', name: 'TRACKER', hp: 6, type: 'ANGEL', image: '/assets/cards/minions/MI019_tracker.jpg' },
  { id: 'MI020', name: 'CRONE', hp: 5, type: 'HUMAN', image: '/assets/cards/minions/MI020_crone.jpg' },
];

export const ALL_GATE_BOSSES: GateBossDef[] = [
  {
    id: 'G001', bossId: 'BB001', level: 1, minionReq: 1,
    gateName: 'THE BONEWAY', bossName: 'ANRAZA, IRONSCALE RACKETEER', bossHp: 6,
    unlockRequirement: '2x cards that sum to more than 12',
    gateImage: '/assets/cards/gates/G001.jpg', bossImage: '/assets/cards/bosses/BB001.jpg',
  },
  {
    id: 'G002', bossId: 'BB002', level: 2, minionReq: 2,
    gateName: 'PHANTASM PASTURE', bossName: 'THUNDERHORN', bossHp: 9,
    unlockRequirement: '2x cards that sum to less than 10',
    gateImage: '/assets/cards/gates/G002.jpg', bossImage: '/assets/cards/bosses/BB002.jpg',
  },
  {
    id: 'G003', bossId: 'BB003', level: 3, minionReq: 2,
    gateName: 'SERPENT CANYON DIVIDE', bossName: 'MIKA, THE MAMBA', bossHp: 10,
    unlockRequirement: '1x card of each suit',
    gateImage: '/assets/cards/gates/G003.jpg', bossImage: '/assets/cards/bosses/BB003.jpg',
  },
  {
    id: 'G004', bossId: 'BB004', level: 1, minionReq: 1,
    gateName: 'THE RIVER PASSAGE', bossName: 'THE FERRYMAN', bossHp: 6,
    unlockRequirement: '1x INFERNAL (CLUBS/SPADES), 1x RADIANT (DIAMONDS/HEARTS)',
    gateImage: '/assets/cards/gates/G004.jpg', bossImage: '/assets/cards/bosses/BB004.jpg',
  },
  {
    id: 'G005', bossId: 'BB005', level: 2, minionReq: 1,
    gateName: 'STIFLED ARCH', bossName: 'ERELIM, RADIANT RANGER', bossHp: 8,
    unlockRequirement: '1x DIAMOND and 1x SPADE',
    gateImage: '/assets/cards/gates/G005.jpg', bossImage: '/assets/cards/bosses/BB005.jpg',
  },
  {
    id: 'G006', bossId: 'BB006', level: 3, minionReq: 2,
    gateName: 'GATES OF FINAL JUDGEMENT', bossName: "ABRAHAM, DEATH'S DEALER", bossHp: 10,
    unlockRequirement: '3x Face Cards',
    gateImage: '/assets/cards/gates/G006.jpg', bossImage: '/assets/cards/bosses/BB006.jpg',
  },
  {
    id: 'G007', bossId: 'BB007', level: 1, minionReq: 1,
    gateName: 'LUMINOUS MINE', bossName: 'THE ARBITER', bossHp: 7,
    unlockRequirement: '2x DIAMONDS or 2x HEARTS',
    gateImage: '/assets/cards/gates/G007.jpg', bossImage: '/assets/cards/bosses/BB007.jpg',
  },
  {
    id: 'G008', bossId: 'BB008', level: 2, minionReq: 1,
    gateName: 'SANGUINE PILLARS', bossName: 'KALI, DESPERADO', bossHp: 8,
    unlockRequirement: '2x SPADES or 2x CLUBS',
    gateImage: '/assets/cards/gates/G008.jpg', bossImage: '/assets/cards/bosses/BB008.jpg',
  },
  {
    id: 'G009', bossId: 'BB009', level: 3, minionReq: 2,
    gateName: 'IRONSCALE MANOR', bossName: 'BALTHUS, IRONSCALE BARON', bossHp: 11,
    unlockRequirement: '3x cards, each with value less than 7',
    gateImage: '/assets/cards/gates/G009.jpg', bossImage: '/assets/cards/bosses/BB009.jpg',
  },
  {
    id: 'G010', bossId: 'BB010', level: 1, minionReq: 1,
    gateName: "CALIBAN'S PATH", bossName: 'CALIBAN, PILGRIM', bossHp: 6,
    unlockRequirement: '2x cards, each with a value over 7',
    gateImage: '/assets/cards/gates/G010.jpg', bossImage: '/assets/cards/bosses/BB010.jpg',
  },
  {
    id: 'G011', bossId: 'BB011', level: 2, minionReq: 2,
    gateName: "CALIBAN'S PRISON", bossName: 'CALIBAN, CAPTIVE', bossHp: 8,
    unlockRequirement: '2x INFERNAL cards, each with a value over 7',
    gateImage: '/assets/cards/gates/G011.jpg', bossImage: '/assets/cards/bosses/BB011.jpg',
  },
  {
    id: 'G012', bossId: 'BB012', level: 3, minionReq: 2,
    gateName: "CALIBAN'S NETHERSCAPE", bossName: 'CALIBAN, LOST SOUL', bossHp: 10,
    unlockRequirement: '3x cards that match the value of a River card',
    gateImage: '/assets/cards/gates/G012.jpg', bossImage: '/assets/cards/bosses/BB012.jpg',
  },
];

export const ALL_CHARACTERS: CharacterDef[] = [
  {
    id: 'trench',
    name: 'Trench',
    maxHp: 13,
    radiantImage: '/assets/cards/characters/trench_radiant.jpg',
    infernalImage: '/assets/cards/characters/trench_infernal.jpg',
    radiantTitle: 'Frontier Justice',
    infernalTitle: 'The Hothead',
    radiantSpecialName: 'Peacemaker',
    radiantSpecialText: 'At the start of your Character Phase, if you have 6 or fewer ♥, gain a diamond token.',
    infernalSpecialName: "Line 'Em Up",
    infernalSpecialText: 'At the start of your Character Phase, if you have 6 or fewer ♥, gain a +-1 token.',
    abilities: [
      {
        id: 'CA001',
        number: 1,
        name: 'Reckless Abandon',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'STRAIGHT (3)', effect: '3 💥' },
          { requirement: 'STRAIGHT (4)', effect: '4 💥' },
          { requirement: 'STRAIGHT (5)', effect: '4 💥, TARGET 2' },
        ],
        special: 'Take 1 💥 unless this ability defeats an Enemy.',
      },
      {
        id: 'CA002',
        number: 2,
        name: 'Frightening Visage',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'PAIR', effect: '2 💥, TAKE 1 💥' },
          { requirement: 'TWO PAIRS', effect: '3 💥, TAKE 1 💥' },
          { requirement: '3 OF A KIND', effect: '3 💥' },
        ],
        special: 'Deal +1 💥 per face card used to activate this ability.',
      },
      {
        id: 'CA003',
        number: 3,
        name: 'Second Wind',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'FLUSH (3)', effect: 'HEAL 1 ♥, RECYCLE 1' },
          { requirement: 'FLUSH (4)', effect: 'HEAL 2 ♥, RECYCLE 2' },
          { requirement: 'FLUSH (5)', effect: 'HEAL 3 ♥, RECYCLE 3' },
        ],
        special: 'Double the healing and recycling if Trench has 6 or fewer ♥.',
      },
      {
        id: 'CA004',
        number: 4,
        name: "Sheriff's Retribution",
        upgradeLevel: 3,
        tiers: [
          { requirement: 'FULL HOUSE', effect: '3 💥' },
          { requirement: 'FOUR OF A KIND', effect: '5 💥 TO ALL ENEMIES' },
        ],
        special: 'Deal +1 💥 for each 2 💥 on Trench, rounded up. If the hand contains only Eights and Aces, instead deal +1 💥 per 1 💥 on Trench.',
      },
    ],
    upgrades: [
      {
        level: 2,
        sideA: {
          id: 'CU001',
          ability1Num: 1,
          ability1Name: 'Reckless Abandon',
          ability1Text: 'For each DIAMOND used, RECYCLE 1.',
          ability2Num: 2,
          ability2Name: 'Frightening Visage',
          ability2Text: '+1 💥 for each INFERNAL set.',
        },
        sideB: {
          id: 'CU002',
          ability1Num: 1,
          ability1Name: 'Reckless Abandon',
          ability1Text: 'If the straight is INFERNAL, deal +2 💥, but take +1 💥 if this ability does not defeat an enemy.',
          ability2Num: 2,
          ability2Name: 'Frightening Visage',
          ability2Text: 'If at least one RADIANT set is formed, each Character may search the lost pile for any face card and BANK it.',
        },
      },
      {
        level: 3,
        sideA: {
          id: 'CU003',
          ability1Num: 3,
          ability1Name: 'Second Wind',
          ability1Text: 'This ability also heals other Characters for half the amount, rounded up.',
          ability2Num: 4,
          ability2Name: "Sheriff's Retribution",
          ability2Text: 'Gain 4x SPADE tokens.',
        },
        sideB: {
          id: 'CU004',
          ability1Num: 3,
          ability1Name: 'Second Wind',
          ability1Text: 'May deal 1 💥 to all Enemies and all Characters 3 💥 before the rest of this ability activates.',
          ability2Num: 4,
          ability2Name: "Sheriff's Retribution",
          ability2Text: 'If this ability defeats an Enemy, Characters take no 💥 during the next Enemy Phase.',
        },
      },
    ],
  },
  {
    id: 'wren',
    name: 'Wren',
    maxHp: 12,
    radiantImage: '/assets/cards/characters/wren_radiant.jpg',
    infernalImage: '/assets/cards/characters/wren_infernal.jpg',
    radiantTitle: "Beggar's Hope",
    infernalTitle: "Banker's Bane",
    radiantSpecialName: 'Fill the Coffers',
    radiantSpecialText: 'After your draw step, LOOT 1. If you discard a Radiant card this way, BANK it.',
    infernalSpecialName: 'Looter Shooter',
    infernalSpecialText: 'After your draw step, LOOT 1. If you discard an Infernal card this way, deal 1 💥 to any target.',
    abilities: [
      {
        id: 'CA005',
        number: 1,
        name: 'Hired Gun',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'PAIR', effect: '1 💥, BANK 1' },
          { requirement: 'THREE OF A KIND', effect: '3 💥, BANK 1' },
          { requirement: 'FOUR OF A KIND', effect: '4 💥, BANK 3' },
        ],
      },
      {
        id: 'CA006',
        number: 2,
        name: 'Healthy Finances',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'STRAIGHT (3)', effect: '1 💥, HEAL 1 ♥' },
          { requirement: 'STRAIGHT (4)', effect: '2 💥, HEAL 2 ♥' },
          { requirement: 'STRAIGHT (5)', effect: '3 💥, HEAL 2 ♥, RECYCLE 2' },
        ],
        special: 'If there are 3 cards in your BANK, discard 1 to repeat this ability once.',
      },
      {
        id: 'CA007',
        number: 3,
        name: 'Double Tap',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'FLUSH (3)', effect: '2 💥' },
          { requirement: 'FLUSH (4)', effect: '3 💥' },
          { requirement: 'FLUSH (5)', effect: '3 💥, TARGET 2' },
        ],
        special: 'Double damage against Enemies that are already damaged.',
      },
      {
        id: 'CA008',
        number: 4,
        name: 'Bankbuster',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'STRAIGHT (5), NO FACE CARDS', effect: '2 💥 TO ALL ENEMIES' },
          { requirement: 'FLUSH (5), NO FACE CARDS', effect: '3 💥 TO ALL ENEMIES' },
        ],
        special: 'Reveal the top card of the deck. Repeat this ability for each banked card you have with a higher value. Then discard your BANK.',
      },
    ],
    upgrades: [
      {
        level: 2,
        sideA: {
          id: 'CU005',
          ability1Num: 1,
          ability1Name: 'Hired Gun',
          ability1Text: 'Instead of BANKING, each Character may gain a number of +-1 tokens equal to the number of cards that would have been BANKED.',
          ability2Num: 2,
          ability2Name: 'Healthy Finances',
          ability2Text: 'If your BANK contains 3 INFERNAL cards, this ability does +1 💥.',
        },
        sideB: {
          id: 'CU006',
          ability1Num: 1,
          ability1Name: 'Hired Gun',
          ability1Text: 'Instead of BANKING, you may deal +1 💥 for each card that would have been BANKED.',
          ability2Num: 2,
          ability2Name: 'Healthy Finances',
          ability2Text: 'If your BANK contains 3 RADIANT cards, increase the healing and RECYCLING by 1.',
        },
      },
      {
        level: 3,
        sideA: {
          id: 'CU007',
          ability1Num: 3,
          ability1Name: 'Double Tap',
          ability1Text: 'If the flush is RADIANT, search the deck, discard, or lost pile for the 5 of HEARTS and BANK it.',
          ability2Num: 4,
          ability2Name: 'Bankbuster',
          ability2Text: 'During the cleanup phase, for each INFERNAL card discarded to this ability, BANK 1 card of your choice from the lost pile.',
        },
        sideB: {
          id: 'CU008',
          ability1Num: 3,
          ability1Name: 'Double Tap',
          ability1Text: 'If the flush uses INFERNAL cards, each Character gains 1x SPADES or 1x CLUBS tokens.',
          ability2Num: 4,
          ability2Name: 'Bankbuster',
          ability2Text: 'For each time this ability is repeated, RECYCLE 3.',
        },
      },
    ],
  },
  {
    id: 'ferhity',
    name: 'Ferhity',
    maxHp: 12,
    radiantImage: '/assets/cards/characters/ferhity_radiant.jpg',
    infernalImage: '/assets/cards/characters/ferhity_infernal.jpg',
    radiantTitle: 'Guided Barman',
    infernalTitle: 'Haunted Tippler',
    radiantSpecialName: 'Libation Insulation',
    radiantSpecialText: 'Once per Enemy Phase, you may discard a token to prevent up to 2 💥.',
    infernalSpecialName: 'Tap Into Spirits',
    infernalSpecialText: 'Once during each of your Character Phases, you may discard two cards from the BANK that share a suit to gain a token of that suit.',
    abilities: [
      {
        id: 'CA009',
        number: 1,
        name: 'Happy Hour',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'STRAIGHT (3)', effect: '2 💥' },
          { requirement: 'STRAIGHT (4)', effect: '3 💥' },
          { requirement: 'STRAIGHT (5)', effect: '4 💥' },
        ],
        special: 'Gain a suit change token of any one suit used to activate this ability.',
      },
      {
        id: 'CA010',
        number: 2,
        name: 'Spirit & Chaser',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'FLUSH (3)', effect: 'GAIN A +-1 TOKEN' },
          { requirement: 'FLUSH (4)', effect: 'RECYCLE 2, GAIN 2 +-1 TOKENS' },
          { requirement: 'FLUSH (5)', effect: 'HEAL 2 ♥, RECYCLE 2, GAIN 2 +-1 TOKENS' },
        ],
        special: 'Haunt an Enemy (place one of your tokens on them, they take 1 💥 at the end of each cleanup phase for each token on them).',
      },
      {
        id: 'CA011',
        number: 3,
        name: 'On The House',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'TWO PAIRS', effect: '2 💥' },
          { requirement: '3 OF A KIND', effect: '2 💥, TARGET 2' },
          { requirement: 'TWO PAIRS, 1 RADIANT AND 1 INFERNAL', effect: '3 💥, TARGET 2' },
        ],
        special: 'If a +-1 token was used to activate this ability, RECYCLE 2. If a suit change token was used to activate this ability, Haunt an Enemy with that token.',
      },
      {
        id: 'CA012',
        number: 4,
        name: 'Last Call',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'STRAIGHT (4) FLUSH', effect: '3 💥' },
          { requirement: 'STRAIGHT FLUSH (5)', effect: '4 💥' },
        ],
        special: 'Gain any suit change token and a +-1 token. Then discard any number of tokens to repeat the 💥 of this ability that many times. May choose new targets each time.',
      },
    ],
    upgrades: [
      {
        level: 2,
        sideA: {
          id: 'CU009',
          ability1Num: 1,
          ability1Name: 'Happy Hour',
          ability1Text: 'May reduce the 💥 by 1 to gain an additional suit change token of the same suit. This token can be given to allies.',
          ability2Num: 2,
          ability2Name: 'Spirit & Chaser',
          ability2Text: 'May choose to gain CLUBS or HEARTS tokens instead of +-1 tokens.',
        },
        sideB: {
          id: 'CU010',
          ability1Num: 1,
          ability1Name: 'Happy Hour',
          ability1Text: 'If this ability targets a HAUNTED Enemy, deal +1 💥 and heal any Character 1 ♥.',
          ability2Num: 2,
          ability2Name: 'Spirit & Chaser',
          ability2Text: 'May HAUNT an additional time when activating this ability.',
        },
      },
      {
        level: 3,
        sideA: {
          id: 'CU011',
          ability1Num: 3,
          ability1Name: 'On The House',
          ability1Text: "If this ability defeats a HAUNTED minion, gain that minion's rewards twice.",
          ability2Num: 4,
          ability2Name: 'Last Call',
          ability2Text: 'All Characters heal 1 ♥ for each token discarded to this ability.',
        },
        sideB: {
          id: 'CU012',
          ability1Num: 3,
          ability1Name: 'On The House',
          ability1Text: 'If this ability defeats a HAUNTED enemy, move up to 1 token from them onto another enemy and that enemy becomes HAUNTED.',
          ability2Num: 4,
          ability2Name: 'Last Call',
          ability2Text: 'Before activating this ability, gain all tokens from all HAUNTED Enemies.',
        },
      },
    ],
  },
  {
    id: 'rime',
    name: 'Rime',
    maxHp: 11,
    radiantImage: '/assets/cards/characters/rime_radiant.jpg',
    infernalImage: '/assets/cards/characters/rime_infernal.jpg',
    radiantTitle: 'Soothsinger',
    infernalTitle: 'Banshee',
    radiantSpecialName: 'Thunderous Crescendo',
    radiantSpecialText: 'Once per game, when this Character reaches 0 ♥ deal 3 💥 to all Enemies.',
    infernalSpecialName: "Banshee's Encore",
    infernalSpecialText: 'Once per game, when this Character would reach 0 ♥, instead set her ♥ to 1 and she takes no 💥 until the end of the next Cleanup Phase.',
    abilities: [
      {
        id: 'CA013',
        number: 1,
        name: 'High Note',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'PAIR', effect: '1 💥, HEAL 1 ♥' },
          { requirement: 'TWO PAIRS', effect: '2 💥, HEAL 2 ♥' },
          { requirement: 'THREE OF A KIND', effect: '3 💥, HEAL 3 ♥' },
        ],
        special: 'May convert the 💥 into RECYCLING.',
      },
      {
        id: 'CA014',
        number: 2,
        name: 'Upstage',
        upgradeLevel: 2,
        tiers: [
          { requirement: 'FLUSH (3)', effect: '1 💥, TARGET 2' },
          { requirement: 'FLUSH (4)', effect: '2 💥, TARGET 2' },
          { requirement: 'FLUSH (5)', effect: '3 💥, TARGET 2' },
        ],
        special: 'Double damage against Enemies that damaged Rime this turn.',
      },
      {
        id: 'CA015',
        number: 3,
        name: 'Stunning Serenade',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'STRAIGHT (3)', effect: '2 💥' },
          { requirement: 'STRAIGHT (4)', effect: '3 💥' },
          { requirement: 'STRAIGHT (5)', effect: '4 💥' },
        ],
        special: 'Enemies damaged by this ability cannot activate their strong ability next turn.',
      },
      {
        id: 'CA016',
        number: 4,
        name: 'Witching Hour',
        upgradeLevel: 3,
        tiers: [
          { requirement: 'FULL HOUSE', effect: 'HEAL 6 ♥' },
          { requirement: 'FOUR OF A KIND', effect: 'HEAL 9 ♥' },
        ],
        special: 'Any healing above max ♥ is converted to 💥 that you may distribute across any number of Enemies.',
      },
    ],
    upgrades: [
      {
        level: 2,
        sideA: {
          id: 'CU013',
          ability1Num: 1,
          ability1Name: 'High Note',
          ability1Text: 'If all cards used in this ability are 7 or higher, add +1 to both the healing and the 💥.',
          ability2Num: 2,
          ability2Name: 'Upstage',
          ability2Text: 'If no Enemies take double damage from this ability, each Character gains a +-1 token.',
        },
        sideB: {
          id: 'CU014',
          ability1Num: 1,
          ability1Name: 'High Note',
          ability1Text: 'You may convert either the healing or damage to RECYCLING.',
          ability2Num: 2,
          ability2Name: 'Upstage',
          ability2Text: 'If no Enemies take double damage from this ability, each Character gains 1x DIAMOND or 1x SPADES token.',
        },
      },
      {
        level: 3,
        sideA: {
          id: 'CU015',
          ability1Num: 3,
          ability1Name: 'Stunning Serenade',
          ability1Text: 'If an Enemy damaged by this ability would use their strong ability next turn, they instead use no ability that turn.',
          ability2Num: 4,
          ability2Name: 'Witching Hour',
          ability2Text: 'If an Enemy damaged by this ability SHREDS cards next turn, they take 1 💥 for each card SHREDDED.',
        },
        sideB: {
          id: 'CU016',
          ability1Num: 3,
          ability1Name: 'Stunning Serenade',
          ability1Text: 'If this ability defeats an Enemy, RECYCLE until you RECYCLE 2 INFERNAL cards.',
          ability2Num: 4,
          ability2Name: 'Witching Hour',
          ability2Text: 'Heal +2 ♥, and can distribute healing among any number of Characters.',
        },
      },
    ],
  },
];

export const KEYWORDS_REF: { term: string; desc: string }[] = [
  { term: 'TARGET X', desc: "Deal this effect's 💥 to X number of Enemies of your choice. (If an Ability Card deals 💥 and has no Target value, it is considered Target 1.)" },
  { term: 'SHRED X', desc: 'Place the top X Soul Deck cards into the Lost Pile.' },
  { term: 'BANK X', desc: 'Reveal the top X Soul Deck cards and place them in your Bank (3-card Bank limit!).' },
  { term: 'GATE X', desc: 'Reveal the top X Soul Deck cards and place any number of them on the current Gate. Discard the rest.' },
  { term: 'LOOT X', desc: 'Draw the top X Soul Deck cards into your hand, then discard X number of cards from your hand.' },
  { term: 'RECYCLE X', desc: 'Shuffle the Lost Pile and place the top X cards from it into the Discard, face up.' },
  { term: 'TAMPER X', desc: 'Draw the top X Soul Deck cards and replace any number of River cards with the drawn cards. Discard the rest.' },
  { term: 'HAUNT (Ferhity)', desc: 'Place a Suit Change or +-1 Token from supply/stash on an Enemy. At the end of Cleanup/Character Phase, Enemies take 1 💥 per Haunt Token.' },
];

export const PHASES_REF: { step: number; name: string; summary: string }[] = [
  { step: 1, name: 'Deal Phase', summary: 'Deal the top 6 Soul Cards from the Soul Deck into the River.' },
  { step: 2, name: 'Enemy Phase', summary: 'Activate Boss first, then Minions in any order. Use Strong Ability if River meets requirement, else Weak Ability (or nothing).' },
  { step: 3, name: 'Character Phase', summary: '1. Draw 3 cards. 2. Play each card differently: 1 to River, 1 for Action (then Discard), 1 to Gate or Bank. 3. Activate 1 Ability Card (place Penance token; unused River cards -> Lost, used -> Discard).' },
  { step: 4, name: 'Cleanup Phase', summary: '1. Reveal Minions to meet Gate/Boss Minion Req. 2. If Gate unlocked, discard its cards and flip to Boss. 3. Pass turn.' },
];
