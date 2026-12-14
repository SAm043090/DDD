import React, { useState } from 'react';
import {
  ALL_CHARACTERS,
  ALL_GATE_BOSSES,
  DIFFICULTY_LEVELS,
  Difficulty,
} from '../data/cards';
import { VariantsConfig } from '../types/game';
import { Play, Users, User, Globe, RotateCcw, BookOpen, HardDrive, Smartphone, Monitor } from 'lucide-react';

interface SetupScreenProps {
  hasSavedGame: boolean;
  layoutMode: 'table' | 'iphone';
  onToggleLayoutMode: () => void;
  onStartGame: (config: {
    playerCount: 1 | 2;
    characters: ('trench' | 'wren' | 'ferhity' | 'rime')[];
    difficulty: Difficulty;
    variants: VariantsConfig;
    customGateIds?: [string, string, string];
  }) => void;
  onResumeSaved: () => void;
  onOpenSaves: () => void;
  onOpenJoinRoom: () => void;
  onOpenReference: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  hasSavedGame,
  layoutMode,
  onToggleLayoutMode,
  onStartGame,
  onResumeSaved,
  onOpenSaves,
  onOpenJoinRoom,
  onOpenReference,
}) => {
  const [playerCount, setPlayerCount] = useState<1 | 2>(1);
  const [char1, setChar1] = useState<'trench' | 'wren' | 'ferhity' | 'rime'>('trench');
  const [char2, setChar2] = useState<'trench' | 'wren' | 'ferhity' | 'rime'>('wren');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [useCustomGates, setUseCustomGates] = useState(false);
  const [customGates, setCustomGates] = useState<[string, string, string]>([
    'G001',
    'G002',
    'G003',
  ]);
  const [variants, setVariants] = useState<VariantsConfig>({
    prettyPenance: false,
    shrinkingSoul: false,
    harrowingCharity: false,
  });

  const difficulties: { id: Difficulty; label: string }[] = [
    { id: 'peaceful', label: 'Peaceful' },
    { id: 'easy', label: 'Easy' },
    { id: 'normal', label: 'Normal' },
    { id: 'hard', label: 'Hard' },
    { id: 'infernal', label: 'Infernal' },
  ];

  const handleStart = () => {
    onStartGame({
      playerCount,
      characters: playerCount === 1 ? [char1] : [char1, char2],
      difficulty,
      variants,
      customGateIds: useCustomGates ? customGates : undefined,
    });
  };

  return (
    <div className="table-surface min-h-[100dvh] w-full overflow-y-auto px-4 py-6 lg:px-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3a2e23] pb-4">
          <div>
            <h1 className="font-display text-3xl lg:text-4xl font-extrabold tracking-wide text-[#f4ead8]">
              DRAWING DEAD
            </h1>
            <p className="mt-1 text-sm text-[#b7a386]">
              Digital tabletop sandbox · Full manual manipulation for browser & tablet landscape
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleLayoutMode}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-700/60 bg-[#251d17] px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-[#33271e] whitespace-nowrap"
            >
              {layoutMode === 'iphone' ? (
                <>
                  <Monitor className="h-3.5 w-3.5 text-amber-400" />
                  <span>Original Mode</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5 text-amber-400" />
                  <span>iPhone Mode</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenReference}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#3e3125] bg-[#211a15] px-3.5 py-2 text-xs font-semibold text-[#e6d8c3] hover:bg-[#2d231c] whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              <span>Rules & Keywords</span>
            </button>
            <button
              type="button"
              onClick={onOpenJoinRoom}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#3e3125] bg-[#211a15] px-3.5 py-2 text-xs font-semibold text-[#e6d8c3] hover:bg-[#2d231c] whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 text-amber-400" />
              <span>Join Online Room</span>
            </button>
            <button
              type="button"
              onClick={onOpenSaves}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#3e3125] bg-[#211a15] px-3.5 py-2 text-xs font-semibold text-[#e6d8c3] hover:bg-[#2d231c] whitespace-nowrap"
            >
              <HardDrive className="h-3.5 w-3.5 text-amber-400" />
              <span>Device Saves</span>
            </button>
            {hasSavedGame && (
              <button
                type="button"
                onClick={onResumeSaved}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-700/60 bg-amber-950/60 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Resume Last Table</span>
              </button>
            )}
          </div>
        </div>

        {/* Main 2-column landscape layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Character Selection */}
          <div className="lg:col-span-7 rounded-xl border border-[#352a21] bg-[#1b1613]/90 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-[#f3ece0]">
                1. Players & Characters
              </h2>
              <div className="flex items-center gap-1 rounded-lg bg-[#120e0c] p-1">
                <button
                  type="button"
                  onClick={() => setPlayerCount(1)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    playerCount === 1
                      ? 'bg-amber-700 text-white'
                      : 'text-[#b5a389] hover:text-[#f3ece0]'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>1 Player (Solo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerCount(2)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    playerCount === 2
                      ? 'bg-amber-700 text-white'
                      : 'text-[#b5a389] hover:text-[#f3ece0]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>2 Players (Co-op)</span>
                </button>
              </div>
            </div>

            {/* Character Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ALL_CHARACTERS.map((char) => {
                const isP1 = char1 === char.id;
                const isP2 = playerCount === 2 && char2 === char.id;
                return (
                  <div
                    key={char.id}
                    className={`flex flex-col rounded-lg border p-1.5 transition-all ${
                      isP1 || isP2
                        ? 'border-amber-500 bg-[#271e17] shadow-lg'
                        : 'border-[#33281f] bg-[#16120f] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={char.radiantImage}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="w-full rounded object-cover"
                    />
                    <div className="mt-2 flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (playerCount === 2 && char2 === char.id) {
                            setChar2(char1);
                          }
                          setChar1(char.id);
                        }}
                        className={`flex-1 rounded py-1 text-[11px] font-bold transition-colors ${
                          isP1
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#2b221b] text-[#cbbba2] hover:bg-[#3a2d24]'
                        }`}
                      >
                        {playerCount === 1 ? (isP1 ? 'Selected' : 'Select') : isP1 ? 'P1' : 'Set P1'}
                      </button>
                      {playerCount === 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (char1 === char.id) {
                              setChar1(char2);
                            }
                            setChar2(char.id);
                          }}
                          className={`flex-1 rounded py-1 text-[11px] font-bold transition-colors ${
                            isP2
                              ? 'bg-sky-700 text-white'
                              : 'bg-[#2b221b] text-[#cbbba2] hover:bg-[#3a2d24]'
                          }`}
                        >
                          {isP2 ? 'P2' : 'Set P2'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Difficulty, Gates & Variants */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#352a21] bg-[#1b1613]/90 p-4 space-y-4">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display text-base font-bold text-[#f3ece0]">
                    2. Difficulty & Gates
                  </h2>
                  <button
                    type="button"
                    onClick={() => setUseCustomGates((v) => !v)}
                    className="text-xs font-medium text-amber-400 hover:underline"
                  >
                    {useCustomGates ? 'Use Standard Difficulty' : 'Pick Custom Gates'}
                  </button>
                </div>

                {!useCustomGates ? (
                  <div className={layoutMode === 'iphone' ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-5 gap-1.5'}>
                    {difficulties.map((d) => {
                      const lvls = DIFFICULTY_LEVELS[d.id];
                      const active = difficulty === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDifficulty(d.id)}
                          className={`flex flex-col items-center justify-center rounded-lg border py-2.5 px-1 text-center transition-colors min-h-[48px] ${
                            active
                              ? 'border-amber-500 bg-amber-900/40 text-amber-100'
                              : 'border-[#33281f] bg-[#14100d] text-[#b5a389] hover:border-[#4e3e30]'
                          }`}
                        >
                          <span className="text-xs font-bold">{d.label}</span>
                          <span className="mt-1 font-mono-num text-[10px] text-[#cbbba2]">
                            {lvls.join(' · ')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {[0, 1, 2].map((idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-14 text-xs font-semibold text-[#cbbba2]">
                          Gate {idx + 1}
                        </span>
                        <select
                          value={customGates[idx]}
                          onChange={(e) => {
                            const next: [string, string, string] = [...customGates] as [
                              string,
                              string,
                              string,
                            ];
                            next[idx] = e.target.value;
                            setCustomGates(next);
                          }}
                          className="flex-1 rounded-lg border border-[#3a2e23] bg-[#120e0c] px-2.5 py-1.5 text-xs text-[#f3ece0]"
                        >
                          {ALL_GATE_BOSSES.map((gb) => (
                            <option key={gb.id} value={gb.id}>
                              Lvl {gb.level} — {gb.gateName} ({gb.bossName})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Variants */}
              <div className="border-t border-[#2e241b] pt-3">
                <h2 className="font-display text-sm font-bold text-[#f3ece0] mb-2">
                  3. Optional Variants
                </h2>
                <div className="space-y-2 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-[#2d231b] bg-[#15110e] p-2 hover:border-[#443528]">
                    <input
                      type="checkbox"
                      checked={variants.prettyPenance}
                      onChange={(e) =>
                        setVariants((v) => ({ ...v, prettyPenance: e.target.checked }))
                      }
                      className="mt-0.5 accent-amber-600"
                    />
                    <div>
                      <div className="font-semibold text-[#f3ece0]">Pretty Penance</div>
                      <div className="text-[11px] text-[#a39075]">
                        Use +-1 tokens on Ability Cards instead of the Penance Token.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-[#2d231b] bg-[#15110e] p-2 hover:border-[#443528]">
                    <input
                      type="checkbox"
                      checked={variants.shrinkingSoul}
                      onChange={(e) =>
                        setVariants((v) => ({ ...v, shrinkingSoul: e.target.checked }))
                      }
                      className="mt-0.5 accent-amber-600"
                    />
                    <div>
                      <div className="font-semibold text-[#f3ece0]">Shrinking Soul</div>
                      <div className="text-[11px] text-[#a39075]">
                        At end of each Enemy Phase, send 1 River card to Lost Pile.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 cursor-pointer rounded-lg border border-[#2d231b] bg-[#15110e] p-2 hover:border-[#443528] ${
                      playerCount === 1 ? 'opacity-45' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={playerCount === 1}
                      checked={playerCount === 2 && variants.harrowingCharity}
                      onChange={(e) =>
                        setVariants((v) => ({ ...v, harrowingCharity: e.target.checked }))
                      }
                      className="mt-0.5 accent-amber-600"
                    />
                    <div>
                      <div className="font-semibold text-[#f3ece0]">
                        Harrowing Charity (2P Only)
                      </div>
                      <div className="text-[11px] text-[#a39075]">
                        Inactive teammate may spend Suit/+-1 tokens by taking 1 💥 each.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg transition-colors hover:bg-amber-600"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Deal & Start Table</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
