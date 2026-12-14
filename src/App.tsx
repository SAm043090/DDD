import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_GATE_BOSSES, ALL_MINIONS, Difficulty, TokenType } from './data/cards';
import { CardInstance, GameState, InspectTarget, Phase, VariantsConfig } from './types/game';
import {
  createNewGame,
  formatTime,
  getActiveGateIndex,
  getSoulDef,
  shuffle,
  uid,
} from './utils/gameFactory';
import { SetupScreen } from './components/SetupScreen';
import { ArenaSection } from './components/ArenaSection';
import { PlayerDock } from './components/PlayerDock';
import { MobileTabletop } from './components/MobileTabletop';
import {
  InspectModal,
  OnlineRoomModal,
  PileBrowserModal,
  PileKind,
  ReferenceModal,
  RevealedTrayModal,
  SaveLoadModal,
} from './components/Modals';
import {
  createSaveSlot,
  deleteSaveSlot,
  listSaveSlots,
  loadAutosave,
  overwriteSaveSlot,
  saveAutosave,
  SaveSlot,
} from './utils/storage';
import {
  Undo2,
  BookOpen,
  ScrollText,
  Globe,
  RotateCcw,
  ChevronRight,
  X,
  Trophy,
  Save,
  Smartphone,
} from 'lucide-react';

const LAYOUT_MODE_KEY = 'drawing_dead_layout_mode_v1';

const PHASES: { id: Phase; label: string }[] = [
  { id: 'deal', label: '1. Deal' },
  { id: 'enemy', label: '2. Enemy' },
  { id: 'character', label: '3. Character' },
  { id: 'cleanup', label: '4. Cleanup' },
];

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);
  const [viewedPlayerIndex, setViewedPlayerIndex] = useState<0 | 1>(0);
  const [saveSlots, setSaveSlots] = useState<SaveSlot[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<'table' | 'iphone'>(() => {
    try {
      const saved = localStorage.getItem(LAYOUT_MODE_KEY);
      if (saved === 'iphone' || saved === 'table') return saved;
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'iphone';
    }
    return 'table';
  });

  const handleToggleLayoutMode = () => {
    setLayoutMode((prev) => {
      const next = prev === 'iphone' ? 'table' : 'iphone';
      try {
        localStorage.setItem(LAYOUT_MODE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Modals & Drawers
  const [inspectTarget, setInspectTarget] = useState<InspectTarget | null>(null);
  const [openPile, setOpenPile] = useState<PileKind | null>(null);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [onlineModalOpen, setOnlineModalOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [victoryDismissed, setVictoryDismissed] = useState(false);

  // Online Room Sync
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const clientIdRef = useRef<string>(uid('client'));

  // Load saved game & slots from device on mount; join ?room= if present
  useEffect(() => {
    setSaveSlots(listSaveSlots());
    const autosaved = loadAutosave();
    if (autosaved) {
      setHasSavedGame(true);
      setLastSavedAt(autosaved.savedAt);
    }

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) {
      joinOnlineRoom(urlRoom.toUpperCase()).catch(() => {
        // fallback cleanly if room expired
      });
    } else if (autosaved) {
      setGameState(autosaved.state);
      setViewedPlayerIndex(autosaved.viewedPlayerIndex ?? 0);
    }
  }, []);

  // Auto-save to device whenever gameState or viewedPlayerIndex changes
  useEffect(() => {
    if (!gameState) return;
    const savedAt = saveAutosave(gameState, viewedPlayerIndex);
    if (savedAt) {
      setHasSavedGame(true);
      setLastSavedAt(savedAt);
    }
  }, [gameState, viewedPlayerIndex]);

  // SSE subscription when connected to an online room
  useEffect(() => {
    if (!roomCode) {
      setSseConnected(false);
      return;
    }

    const es = new EventSource(`/api/rooms/${roomCode}/events`);
    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.senderId === clientIdRef.current) return;
        if (msg.state) {
          setGameState(msg.state as GameState);
        }
      } catch {
        // ignore malformed heartbeat/message
      }
    };

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [roomCode]);

  const pushStateToRoom = useCallback(
    async (code: string, nextState: GameState) => {
      try {
        await fetch(`/api/rooms/${code}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: nextState, senderId: clientIdRef.current }),
        });
      } catch {
        // ignore transient network errors
      }
    },
    []
  );

  // Central state mutation helper with Undo + Log + Online Sync
  const mutateState = useCallback(
    (logMessage: string | null, updater: (prev: GameState) => GameState) => {
      setGameState((prev) => {
        if (!prev) return prev;
        setUndoStack((stack) => [...stack.slice(-24), prev]);
        const updated = updater(prev);
        const next: GameState = {
          ...updated,
          version: prev.version + 1,
          logs: logMessage
            ? [{ id: uid('log'), time: formatTime(), text: logMessage }, ...updated.logs].slice(
                0,
                60
              )
            : updated.logs,
        };
        if (roomCode) {
          pushStateToRoom(roomCode, next);
        }
        return next;
      });
    },
    [roomCode, pushStateToRoom]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setGameState(prev);
    if (roomCode) {
      pushStateToRoom(roomCode, prev);
    }
  };

  // Setup & Room actions
  const handleStartGame = (config: {
    playerCount: 1 | 2;
    characters: ('trench' | 'wren' | 'ferhity' | 'rime')[];
    difficulty: Difficulty;
    variants: VariantsConfig;
    customGateIds?: [string, string, string];
  }) => {
    const fresh = createNewGame(config);
    setUndoStack([]);
    setViewedPlayerIndex(0);
    setVictoryDismissed(false);
    setGameState(fresh);
    if (roomCode) {
      pushStateToRoom(roomCode, fresh);
    }
  };

  const handleResumeSaved = () => {
    const autosaved = loadAutosave();
    if (autosaved) {
      setGameState(autosaved.state);
      setViewedPlayerIndex(autosaved.viewedPlayerIndex ?? 0);
      setLastSavedAt(autosaved.savedAt);
    }
  };

  const handleQuickSave = () => {
    if (!gameState) return;
    const savedAt = saveAutosave(gameState, viewedPlayerIndex);
    if (savedAt) {
      setHasSavedGame(true);
      setLastSavedAt(savedAt);
    }
  };

  const handleSaveNewSlot = (name: string) => {
    if (!gameState) return;
    setSaveSlots(createSaveSlot(name, gameState, viewedPlayerIndex));
  };

  const handleLoadSlot = (slot: SaveSlot) => {
    setUndoStack([]);
    setVictoryDismissed(false);
    setGameState(slot.state);
    setViewedPlayerIndex(slot.viewedPlayerIndex ?? 0);
    if (roomCode) {
      pushStateToRoom(roomCode, slot.state);
    }
  };

  const handleOverwriteSlot = (slotId: string) => {
    if (!gameState) return;
    setSaveSlots(overwriteSaveSlot(slotId, gameState, viewedPlayerIndex));
  };

  const handleDeleteSlot = (slotId: string) => {
    setSaveSlots(deleteSaveSlot(slotId));
  };

  const handleExportFile = () => {
    if (!gameState) return;
    const payload = JSON.stringify(
      {
        game: 'drawing-dead',
        version: 1,
        savedAt: new Date().toISOString(),
        viewedPlayerIndex,
        state: gameState,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `drawing-dead-turn-${gameState.turnNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File): Promise<boolean> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedState: GameState | null = parsed?.state?.gameStarted
        ? parsed.state
        : parsed?.gameStarted
        ? parsed
        : null;
      if (!importedState || !Array.isArray(importedState.players) || !Array.isArray(importedState.gateStack)) {
        return false;
      }
      const vIdx: 0 | 1 = parsed?.viewedPlayerIndex === 1 ? 1 : 0;
      setUndoStack([]);
      setVictoryDismissed(false);
      setGameState(importedState);
      setViewedPlayerIndex(vIdx);
      setSaveModalOpen(false);
      if (roomCode) {
        pushStateToRoom(roomCode, importedState);
      }
      return true;
    } catch {
      return false;
    }
  };

  const createOnlineRoom = async () => {
    const initial =
      gameState ??
      createNewGame({
        playerCount: 2,
        characters: ['trench', 'wren'],
        difficulty: 'normal',
        variants: { prettyPenance: false, shrinkingSoul: false, harrowingCharity: false },
      });
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: initial }),
    });
    if (!res.ok) throw new Error('Failed to create room');
    const data = await res.json();
    if (!gameState) setGameState(initial);
    setRoomCode(data.code);
    window.history.replaceState(null, '', `?room=${data.code}`);
  };

  const joinOnlineRoom = async (code: string) => {
    const clean = code.toUpperCase().trim();
    const res = await fetch(`/api/rooms/${clean}`);
    if (!res.ok) throw new Error('Room not found');
    const data = await res.json();
    if (data.state) {
      setGameState(data.state as GameState);
      setUndoStack([]);
    }
    setRoomCode(clean);
    window.history.replaceState(null, '', `?room=${clean}`);
  };

  const leaveOnlineRoom = () => {
    setRoomCode(null);
    window.history.replaceState(null, '', window.location.pathname);
  };

  // Phase & Turn Navigation (Purely Manual Tracker)
  const setPhase = (phase: Phase) => {
    mutateState(`Phase set to ${phase.toUpperCase()}`, (s) => ({ ...s, phase }));
  };

  const advancePhaseOrTurn = () => {
    mutateState(null, (s) => {
      const order: Phase[] = ['deal', 'enemy', 'character', 'cleanup'];
      const idx = order.indexOf(s.phase);
      if (idx < order.length - 1) {
        const nextPhase = order[idx + 1];
        return {
          ...s,
          phase: nextPhase,
          logs: [
            { id: uid('log'), time: formatTime(), text: `Moved to ${nextPhase.toUpperCase()} phase.` },
            ...s.logs,
          ].slice(0, 60),
        };
      }
      // Next Turn
      const nextPlayerIdx: 0 | 1 =
        s.playerCount === 2 ? (s.activePlayerIndex === 0 ? 1 : 0) : 0;
      setViewedPlayerIndex(nextPlayerIdx);
      return {
        ...s,
        turnNumber: s.turnNumber + 1,
        phase: 'deal',
        activePlayerIndex: nextPlayerIdx,
        logs: [
          {
            id: uid('log'),
            time: formatTime(),
            text: `Turn ${s.turnNumber + 1} started (P${nextPlayerIdx + 1} active).`,
          },
          ...s.logs,
        ].slice(0, 60),
      };
    });
  };

  // Gate & Boss Handlers
  const handleFlipGateBoss = (gateUid: string) => {
    mutateState('Flipped Gate/Boss card', (s) => ({
      ...s,
      gateStack: s.gateStack.map((g) =>
        g.uid === gateUid ? { ...g, flippedToBoss: !g.flippedToBoss } : g
      ),
    }));
  };

  const handleAdjustBossDamage = (gateUid: string, delta: number) => {
    mutateState(null, (s) => ({
      ...s,
      gateStack: s.gateStack.map((g) =>
        g.uid === gateUid ? { ...g, damage: Math.max(0, g.damage + delta) } : g
      ),
    }));
  };

  const handleToggleBossToken = (
    gateUid: string,
    token: TokenType,
    action: 'add' | 'remove',
    idx?: number
  ) => {
    mutateState(
      action === 'add' ? `Placed ${token} token on Boss` : `Removed token from Boss`,
      (s) => ({
        ...s,
        gateStack: s.gateStack.map((g) => {
          if (g.uid !== gateUid) return g;
          if (action === 'add') return { ...g, tokens: [...g.tokens, token] };
          return { ...g, tokens: g.tokens.filter((_, i) => i !== idx) };
        }),
      })
    );
  };

  const handleAdvanceGate = (gateUid: string) => {
    mutateState('Boss defeated! Advanced to next Gate', (s) => ({
      ...s,
      gateStack: s.gateStack.map((g) => (g.uid === gateUid ? { ...g, defeated: true } : g)),
    }));
  };

  const handleMoveGateCard = (
    gateUid: string,
    cardUid: string,
    to: 'discardPile' | 'lostPile' | 'hand' | 'river'
  ) => {
    mutateState(`Moved card from Gate to ${to}`, (s) => {
      const targetGate = s.gateStack.find((g) => g.uid === gateUid);
      const card = targetGate?.cardsOnGate.find((c) => c.uid === cardUid);
      if (!card) return s;

      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };
      const nextGates = s.gateStack.map((g) =>
        g.uid === gateUid
          ? { ...g, cardsOnGate: g.cardsOnGate.filter((c) => c.uid !== cardUid) }
          : g
      );

      if (to === 'discardPile') {
        return { ...s, gateStack: nextGates, discardPile: [cleanCard, ...s.discardPile] };
      }
      if (to === 'lostPile') {
        return { ...s, gateStack: nextGates, lostPile: [cleanCard, ...s.lostPile] };
      }
      if (to === 'river') {
        return { ...s, gateStack: nextGates, river: [...s.river, cleanCard] };
      }
      const nextPlayers = s.players.map((p) =>
        p.playerIndex === viewedPlayerIndex ? { ...p, hand: [...p.hand, cleanCard] } : p
      );
      return { ...s, gateStack: nextGates, players: nextPlayers };
    });
  };

  // Minion Handlers
  const handleRevealMinion = () => {
    mutateState('Revealed a Minion into play', (s) => {
      let deck = [...s.minionDeck];
      let discard = [...s.minionDiscard];
      if (deck.length === 0 && discard.length > 0) {
        deck = shuffle(discard);
        discard = [];
      }
      const nextId = deck.shift();
      if (!nextId) return s;
      return {
        ...s,
        minionDeck: deck,
        minionDiscard: discard,
        activeMinions: [
          ...s.activeMinions,
          { uid: uid('en'), minionId: nextId, damage: 0, tokens: [] },
        ],
      };
    });
  };

  const handleShuffleMinionDeck = () => {
    mutateState('Shuffled Minion Deck', (s) => ({
      ...s,
      minionDeck: shuffle(s.minionDeck),
    }));
  };

  const handleAdjustMinionDamage = (enemyUid: string, delta: number) => {
    mutateState(null, (s) => ({
      ...s,
      activeMinions: s.activeMinions.map((m) =>
        m.uid === enemyUid ? { ...m, damage: Math.max(0, m.damage + delta) } : m
      ),
    }));
  };

  const handleDefeatMinion = (enemyUid: string) => {
    mutateState('Defeated Minion -> Minion Discard', (s) => {
      const target = s.activeMinions.find((m) => m.uid === enemyUid);
      if (!target) return s;
      return {
        ...s,
        activeMinions: s.activeMinions.filter((m) => m.uid !== enemyUid),
        minionDiscard: [target.minionId, ...s.minionDiscard],
      };
    });
  };

  const handleReturnMinionToDeck = (
    enemyUid: string,
    position: 'top' | 'second' | 'shuffle'
  ) => {
    mutateState(`Returned Minion to deck (${position})`, (s) => {
      const target = s.activeMinions.find((m) => m.uid === enemyUid);
      if (!target) return s;
      const nextDeck = [...s.minionDeck];
      if (position === 'top') nextDeck.unshift(target.minionId);
      else if (position === 'second') nextDeck.splice(1, 0, target.minionId);
      else nextDeck.push(target.minionId);
      return {
        ...s,
        activeMinions: s.activeMinions.filter((m) => m.uid !== enemyUid),
        minionDeck: position === 'shuffle' ? shuffle(nextDeck) : nextDeck,
      };
    });
  };

  const handleAdjustMinionToken = (
    enemyUid: string,
    token: TokenType,
    action: 'add' | 'remove',
    idx?: number
  ) => {
    mutateState(
      action === 'add' ? `Placed ${token} token on Minion` : 'Removed token from Minion',
      (s) => ({
        ...s,
        activeMinions: s.activeMinions.map((m) => {
          if (m.uid !== enemyUid) return m;
          if (action === 'add') return { ...m, tokens: [...m.tokens, token] };
          return { ...m, tokens: m.tokens.filter((_, i) => i !== idx) };
        }),
      })
    );
  };

  // Soul Deck & Piles
  const handleDealToRiver = (count: number) => {
    mutateState(`Dealt ${count} card(s) to River`, (s) => {
      const drawn = s.soulDeck.slice(0, count);
      const rest = s.soulDeck.slice(count);
      return { ...s, soulDeck: rest, river: [...s.river, ...drawn] };
    });
  };

  const handleDrawToHand = (count: number) => {
    mutateState(`P${viewedPlayerIndex + 1} drew ${count} card(s) to Hand`, (s) => {
      const drawn = s.soulDeck.slice(0, count);
      const rest = s.soulDeck.slice(count);
      return {
        ...s,
        soulDeck: rest,
        players: s.players.map((p) =>
          p.playerIndex === viewedPlayerIndex ? { ...p, hand: [...p.hand, ...drawn] } : p
        ),
      };
    });
  };

  const handleRevealSoulCards = (count: number) => {
    mutateState(`Revealed top ${count} Soul Card(s)`, (s) => {
      const drawn = s.soulDeck.slice(0, count);
      const rest = s.soulDeck.slice(count);
      return { ...s, soulDeck: rest, revealedTray: [...s.revealedTray, ...drawn] };
    });
  };

  const handleShredSoulCards = (count: number) => {
    mutateState(`Shredded ${count} card(s) to Lost Pile`, (s) => {
      const shredded = s.soulDeck.slice(0, count);
      const rest = s.soulDeck.slice(count);
      return { ...s, soulDeck: rest, lostPile: [...shredded, ...s.lostPile] };
    });
  };

  const handleShuffleSoulDeck = () => {
    mutateState('Shuffled Soul Deck', (s) => ({ ...s, soulDeck: shuffle(s.soulDeck) }));
  };

  const handleReshuffleDiscardIntoDeck = () => {
    mutateState('Shuffled Discard Pile into Soul Deck', (s) => ({
      ...s,
      soulDeck: [...s.soulDeck, ...shuffle(s.discardPile)],
      discardPile: [],
    }));
  };

  const handleRecycleLost = (count: number) => {
    mutateState(`Recycled ${count} card(s) from Lost Pile to Discard`, (s) => {
      const shuffledLost = shuffle(s.lostPile);
      const recycled = shuffledLost.slice(0, count);
      const remaining = shuffledLost.slice(count);
      return {
        ...s,
        lostPile: remaining,
        discardPile: [...recycled, ...s.discardPile],
      };
    });
  };

  // River Manipulation
  const handleToggleRiverSelect = (cardUid: string) => {
    mutateState(null, (s) => ({
      ...s,
      river: s.river.map((c) => (c.uid === cardUid ? { ...c, selected: !c.selected } : c)),
    }));
  };

  const handleClearRiverSelection = () => {
    mutateState(null, (s) => ({
      ...s,
      river: s.river.map((c) => ({ ...c, selected: false })),
    }));
  };

  const handleResolveRiverUsedAndLost = () => {
    mutateState('Resolved River: Marked -> Discard, Unmarked -> Lost Pile', (s) => {
      const used = s.river
        .filter((c) => c.selected)
        .map((c) => ({ ...c, tokens: [], selected: false }));
      const unused = s.river
        .filter((c) => !c.selected)
        .map((c) => ({ ...c, tokens: [], selected: false }));
      return {
        ...s,
        river: [],
        discardPile: [...used, ...s.discardPile],
        lostPile: [...unused, ...s.lostPile],
      };
    });
  };

  const handleApplyTokenToRiverCard = (
    cardUid: string,
    token: TokenType,
    fromPlayerStash: boolean
  ) => {
    mutateState(`Placed ${token} token on River card`, (s) => {
      const player = s.players[viewedPlayerIndex];
      if (fromPlayerStash && (player.tokens[token] ?? 0) <= 0) return s;

      return {
        ...s,
        river: s.river.map((c) =>
          c.uid === cardUid ? { ...c, tokens: [...c.tokens, token] } : c
        ),
        players: fromPlayerStash
          ? s.players.map((p) =>
              p.playerIndex === viewedPlayerIndex
                ? { ...p, tokens: { ...p.tokens, [token]: p.tokens[token] - 1 } }
                : p
            )
          : s.players,
      };
    });
  };

  const handleRemoveTokenFromRiverCard = (
    cardUid: string,
    tokenIdx: number,
    returnToPlayer: boolean
  ) => {
    mutateState('Removed token from River card', (s) => {
      const card = s.river.find((c) => c.uid === cardUid);
      const token = card?.tokens[tokenIdx];
      if (!token) return s;

      return {
        ...s,
        river: s.river.map((c) =>
          c.uid === cardUid ? { ...c, tokens: c.tokens.filter((_, i) => i !== tokenIdx) } : c
        ),
        players: returnToPlayer
          ? s.players.map((p) =>
              p.playerIndex === viewedPlayerIndex
                ? { ...p, tokens: { ...p.tokens, [token]: (p.tokens[token] ?? 0) + 1 } }
                : p
            )
          : s.players,
      };
    });
  };

  const handleMoveRiverCard = (
    cardUid: string,
    to: 'discardPile' | 'lostPile' | 'hand' | 'bank' | 'gate' | 'soulDeckTop' | 'soulDeckBottom'
  ) => {
    mutateState(`Moved River card to ${to}`, (s) => {
      const card = s.river.find((c) => c.uid === cardUid);
      if (!card) return s;
      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };
      const nextRiver = s.river.filter((c) => c.uid !== cardUid);

      if (to === 'discardPile')
        return { ...s, river: nextRiver, discardPile: [cleanCard, ...s.discardPile] };
      if (to === 'lostPile')
        return { ...s, river: nextRiver, lostPile: [cleanCard, ...s.lostPile] };
      if (to === 'soulDeckTop')
        return { ...s, river: nextRiver, soulDeck: [cleanCard, ...s.soulDeck] };
      if (to === 'soulDeckBottom')
        return { ...s, river: nextRiver, soulDeck: [...s.soulDeck, cleanCard] };
      if (to === 'gate') {
        const gIdx = getActiveGateIndex(s.gateStack);
        return {
          ...s,
          river: nextRiver,
          gateStack: s.gateStack.map((g, i) =>
            i === gIdx ? { ...g, cardsOnGate: [...g.cardsOnGate, cleanCard] } : g
          ),
        };
      }
      return {
        ...s,
        river: nextRiver,
        players: s.players.map((p) =>
          p.playerIndex === viewedPlayerIndex
            ? to === 'hand'
              ? { ...p, hand: [...p.hand, cleanCard] }
              : { ...p, bank: [...p.bank, cleanCard] }
            : p
        ),
      };
    });
  };

  const handleSwapRiverWithDeckTop = (cardUid: string) => {
    mutateState('Swapped River card with top of Soul Deck (Tamper)', (s) => {
      const topCard = s.soulDeck[0];
      const target = s.river.find((c) => c.uid === cardUid);
      if (!topCard || !target) return s;
      const cleanTarget: CardInstance = { ...target, tokens: [], selected: false };
      return {
        ...s,
        soulDeck: s.soulDeck.slice(1),
        discardPile: [cleanTarget, ...s.discardPile],
        river: s.river.map((c) => (c.uid === cardUid ? topCard : c)),
      };
    });
  };

  // Revealed Tray Handlers
  const handleMoveRevealed = (
    cardUid: string,
    to: 'hand' | 'bank' | 'gate' | 'riverAdd' | 'discardPile' | 'lostPile' | 'soulDeckTop',
    replaceRiverUid?: string
  ) => {
    mutateState(`Moved revealed card to ${to}`, (s) => {
      const card = s.revealedTray.find((c) => c.uid === cardUid);
      if (!card) return s;
      const nextTray = s.revealedTray.filter((c) => c.uid !== cardUid);
      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };

      if (to === 'discardPile')
        return { ...s, revealedTray: nextTray, discardPile: [cleanCard, ...s.discardPile] };
      if (to === 'lostPile')
        return { ...s, revealedTray: nextTray, lostPile: [cleanCard, ...s.lostPile] };
      if (to === 'soulDeckTop')
        return { ...s, revealedTray: nextTray, soulDeck: [cleanCard, ...s.soulDeck] };
      if (to === 'gate') {
        const gIdx = getActiveGateIndex(s.gateStack);
        return {
          ...s,
          revealedTray: nextTray,
          gateStack: s.gateStack.map((g, i) =>
            i === gIdx ? { ...g, cardsOnGate: [...g.cardsOnGate, cleanCard] } : g
          ),
        };
      }
      if (to === 'riverAdd') {
        if (replaceRiverUid) {
          const oldRiver = s.river.find((c) => c.uid === replaceRiverUid);
          const cleanOld = oldRiver ? [{ ...oldRiver, tokens: [], selected: false }] : [];
          return {
            ...s,
            revealedTray: nextTray,
            discardPile: [...cleanOld, ...s.discardPile],
            river: s.river.map((c) => (c.uid === replaceRiverUid ? cleanCard : c)),
          };
        }
        return { ...s, revealedTray: nextTray, river: [...s.river, cleanCard] };
      }
      return {
        ...s,
        revealedTray: nextTray,
        players: s.players.map((p) =>
          p.playerIndex === viewedPlayerIndex
            ? to === 'hand'
              ? { ...p, hand: [...p.hand, cleanCard] }
              : { ...p, bank: [...p.bank, cleanCard] }
            : p
        ),
      };
    });
  };

  const handleDiscardAllRevealed = () => {
    mutateState('Discarded remaining revealed cards', (s) => ({
      ...s,
      discardPile: [...s.revealedTray, ...s.discardPile],
      revealedTray: [],
    }));
  };

  // Pile Browser Moves
  const handleMoveSoulFromPile = (
    from: 'soulDeck' | 'discardPile' | 'lostPile',
    cardUid: string,
    to: 'hand' | 'bank' | 'river' | 'gate' | 'discardPile' | 'lostPile' | 'soulDeckTop' | 'soulDeckBottom'
  ) => {
    mutateState(`Moved card from ${from} to ${to}`, (s) => {
      const card = s[from].find((c) => c.uid === cardUid);
      if (!card) return s;
      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };
      let nextState: GameState = {
        ...s,
        [from]: s[from].filter((c) => c.uid !== cardUid),
      };

      if (to === 'discardPile')
        nextState = { ...nextState, discardPile: [cleanCard, ...nextState.discardPile] };
      else if (to === 'lostPile')
        nextState = { ...nextState, lostPile: [cleanCard, ...nextState.lostPile] };
      else if (to === 'river')
        nextState = { ...nextState, river: [...nextState.river, cleanCard] };
      else if (to === 'soulDeckTop')
        nextState = { ...nextState, soulDeck: [cleanCard, ...nextState.soulDeck] };
      else if (to === 'soulDeckBottom')
        nextState = { ...nextState, soulDeck: [...nextState.soulDeck, cleanCard] };
      else if (to === 'gate') {
        const gIdx = getActiveGateIndex(nextState.gateStack);
        nextState = {
          ...nextState,
          gateStack: nextState.gateStack.map((g, i) =>
            i === gIdx ? { ...g, cardsOnGate: [...g.cardsOnGate, cleanCard] } : g
          ),
        };
      } else {
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.playerIndex === viewedPlayerIndex
              ? to === 'hand'
                ? { ...p, hand: [...p.hand, cleanCard] }
                : { ...p, bank: [...p.bank, cleanCard] }
              : p
          ),
        };
      }
      return nextState;
    });
  };

  const handleShufflePile = (pile: 'soulDeck' | 'lostPile' | 'minionDeck') => {
    mutateState(`Shuffled ${pile}`, (s) => {
      if (pile === 'minionDeck') return { ...s, minionDeck: shuffle(s.minionDeck) };
      if (pile === 'soulDeck') return { ...s, soulDeck: shuffle(s.soulDeck) };
      return { ...s, lostPile: shuffle(s.lostPile) };
    });
  };

  const handleMoveMinionFromDiscard = (
    minionId: string,
    idx: number,
    to: 'play' | 'deckTop' | 'deckShuffle'
  ) => {
    mutateState(`Moved Minion from discard to ${to}`, (s) => {
      const nextDiscard = s.minionDiscard.filter((_, i) => i !== idx);
      if (to === 'play') {
        return {
          ...s,
          minionDiscard: nextDiscard,
          activeMinions: [...s.activeMinions, { uid: uid('en'), minionId, damage: 0, tokens: [] }],
        };
      }
      const nextDeck = [minionId, ...s.minionDeck];
      return {
        ...s,
        minionDiscard: nextDiscard,
        minionDeck: to === 'deckShuffle' ? shuffle(nextDeck) : nextDeck,
      };
    });
  };

  // Player Dock Handlers
  const handleFlipCharacterSide = (playerIdx: 0 | 1) => {
    mutateState(`P${playerIdx + 1} flipped Character side`, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx
          ? { ...p, side: p.side === 'radiant' ? 'infernal' : 'radiant' }
          : p
      ),
    }));
  };

  const handleAdjustPlayerDamage = (playerIdx: 0 | 1, delta: number) => {
    mutateState(null, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx ? { ...p, damage: Math.max(0, p.damage + delta) } : p
      ),
    }));
  };

  const handleClearPlayerDamage = (playerIdx: 0 | 1) => {
    mutateState(`P${playerIdx + 1} cleared all damage`, (s) => ({
      ...s,
      players: s.players.map((p) => (p.playerIndex === playerIdx ? { ...p, damage: 0 } : p)),
    }));
  };

  const handleAdjustPlayerToken = (playerIdx: 0 | 1, token: TokenType, delta: number) => {
    mutateState(null, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx
          ? {
              ...p,
              tokens: { ...p.tokens, [token]: Math.max(0, (p.tokens[token] ?? 0) + delta) },
            }
          : p
      ),
    }));
  };

  const handleGiveTokenToTeammate = (fromIdx: 0 | 1, token: TokenType) => {
    const toIdx: 0 | 1 = fromIdx === 0 ? 1 : 0;
    mutateState(`P${fromIdx + 1} gave ${token} token to P${toIdx + 1}`, (s) => {
      const giver = s.players[fromIdx];
      if (!giver || (giver.tokens[token] ?? 0) <= 0) return s;
      return {
        ...s,
        players: s.players.map((p) => {
          if (p.playerIndex === fromIdx) {
            return { ...p, tokens: { ...p.tokens, [token]: p.tokens[token] - 1 } };
          }
          if (p.playerIndex === toIdx) {
            return { ...p, tokens: { ...p.tokens, [token]: (p.tokens[token] ?? 0) + 1 } };
          }
          return p;
        }),
      };
    });
  };

  const handlePlacePenance = (playerIdx: 0 | 1, abilityNum: 1 | 2 | 3 | 4 | null) => {
    mutateState(
      abilityNum ? `P${playerIdx + 1} placed Penance on Ability ${abilityNum}` : `P${playerIdx + 1} reset Penance`,
      (s) => ({
        ...s,
        players: s.players.map((p) =>
          p.playerIndex === playerIdx ? { ...p, penanceOnAbility: abilityNum } : p
        ),
      })
    );
  };

  const handleFlipPenance = (playerIdx: 0 | 1) => {
    mutateState(null, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx ? { ...p, penanceFlipped: !p.penanceFlipped } : p
      ),
    }));
  };

  const handleAdjustAbilityToken = (
    playerIdx: 0 | 1,
    abilityNum: 1 | 2 | 3 | 4,
    delta: 1 | -1
  ) => {
    mutateState(null, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx
          ? {
              ...p,
              abilityPlusMinusTokens: {
                ...p.abilityPlusMinusTokens,
                [abilityNum]: Math.max(0, (p.abilityPlusMinusTokens[abilityNum] ?? 0) + delta),
              },
            }
          : p
      ),
    }));
  };

  const handleSetUpgrade = (
    playerIdx: 0 | 1,
    level: 2 | 3,
    side: 'none' | 'sideA' | 'sideB'
  ) => {
    mutateState(`P${playerIdx + 1} set Level ${level} Upgrade: ${side}`, (s) => ({
      ...s,
      players: s.players.map((p) =>
        p.playerIndex === playerIdx
          ? level === 2
            ? { ...p, lvl2Upgrade: side }
            : { ...p, lvl3Upgrade: side }
          : p
      ),
    }));
  };

  const handleMoveHandCard = (
    playerIdx: 0 | 1,
    cardUid: string,
    to: 'river' | 'discardPile' | 'lostPile' | 'gate' | 'bank' | 'soulDeckTop'
  ) => {
    mutateState(`P${playerIdx + 1} played Hand card to ${to}`, (s) => {
      const pl = s.players[playerIdx];
      const card = pl?.hand.find((c) => c.uid === cardUid);
      if (!card) return s;
      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };

      const nextPlayers = s.players.map((p) => {
        if (p.playerIndex !== playerIdx) return p;
        const nextHand = p.hand.filter((c) => c.uid !== cardUid);
        return to === 'bank'
          ? { ...p, hand: nextHand, bank: [...p.bank, cleanCard] }
          : { ...p, hand: nextHand };
      });

      if (to === 'river') return { ...s, players: nextPlayers, river: [...s.river, cleanCard] };
      if (to === 'discardPile')
        return { ...s, players: nextPlayers, discardPile: [cleanCard, ...s.discardPile] };
      if (to === 'lostPile')
        return { ...s, players: nextPlayers, lostPile: [cleanCard, ...s.lostPile] };
      if (to === 'soulDeckTop')
        return { ...s, players: nextPlayers, soulDeck: [cleanCard, ...s.soulDeck] };
      if (to === 'gate') {
        const gIdx = getActiveGateIndex(s.gateStack);
        return {
          ...s,
          players: nextPlayers,
          gateStack: s.gateStack.map((g, i) =>
            i === gIdx ? { ...g, cardsOnGate: [...g.cardsOnGate, cleanCard] } : g
          ),
        };
      }
      return { ...s, players: nextPlayers };
    });
  };

  const handleMoveBankCard = (
    playerIdx: 0 | 1,
    cardUid: string,
    to: 'hand' | 'gate' | 'discardPile' | 'lostPile' | 'river'
  ) => {
    mutateState(`P${playerIdx + 1} moved Bank card to ${to}`, (s) => {
      const pl = s.players[playerIdx];
      const card = pl?.bank.find((c) => c.uid === cardUid);
      if (!card) return s;
      const cleanCard: CardInstance = { ...card, tokens: [], selected: false };

      const nextPlayers = s.players.map((p) => {
        if (p.playerIndex !== playerIdx) return p;
        const nextBank = p.bank.filter((c) => c.uid !== cardUid);
        return to === 'hand'
          ? { ...p, bank: nextBank, hand: [...p.hand, cleanCard] }
          : { ...p, bank: nextBank };
      });

      if (to === 'discardPile')
        return { ...s, players: nextPlayers, discardPile: [cleanCard, ...s.discardPile] };
      if (to === 'lostPile')
        return { ...s, players: nextPlayers, lostPile: [cleanCard, ...s.lostPile] };
      if (to === 'river') return { ...s, players: nextPlayers, river: [...s.river, cleanCard] };
      if (to === 'gate') {
        const gIdx = getActiveGateIndex(s.gateStack);
        return {
          ...s,
          players: nextPlayers,
          gateStack: s.gateStack.map((g, i) =>
            i === gIdx ? { ...g, cardsOnGate: [...g.cardsOnGate, cleanCard] } : g
          ),
        };
      }
      return { ...s, players: nextPlayers };
    });
  };

  const handleDiscardEntireBank = (playerIdx: 0 | 1) => {
    mutateState(`P${playerIdx + 1} discarded entire Bank`, (s) => {
      const pl = s.players[playerIdx];
      if (!pl) return s;
      return {
        ...s,
        discardPile: [...pl.bank, ...s.discardPile],
        players: s.players.map((p) => (p.playerIndex === playerIdx ? { ...p, bank: [] } : p)),
      };
    });
  };

  // Render SetupScreen if no active game
  if (!gameState) {
    return (
      <>
        <SetupScreen
          hasSavedGame={hasSavedGame}
          layoutMode={layoutMode}
          onToggleLayoutMode={handleToggleLayoutMode}
          onStartGame={handleStartGame}
          onResumeSaved={handleResumeSaved}
          onOpenSaves={() => setSaveModalOpen(true)}
          onOpenJoinRoom={() => setOnlineModalOpen(true)}
          onOpenReference={() => setReferenceOpen(true)}
        />
        <ReferenceModal open={referenceOpen} onClose={() => setReferenceOpen(false)} />
        <OnlineRoomModal
          open={onlineModalOpen}
          roomCode={roomCode}
          connected={sseConnected}
          onCreateRoom={createOnlineRoom}
          onJoinRoom={joinOnlineRoom}
          onLeaveRoom={leaveOnlineRoom}
          onClose={() => setOnlineModalOpen(false)}
        />
        <SaveLoadModal
          open={saveModalOpen}
          currentState={null}
          lastSavedAt={lastSavedAt}
          slots={saveSlots}
          onQuickSave={handleQuickSave}
          onSaveNewSlot={handleSaveNewSlot}
          onLoadSlot={handleLoadSlot}
          onOverwriteSlot={handleOverwriteSlot}
          onDeleteSlot={handleDeleteSlot}
          onExportFile={handleExportFile}
          onImportFile={handleImportFile}
          onClose={() => setSaveModalOpen(false)}
        />
      </>
    );
  }

  const allGatesCleared = gameState.gateStack.every((g) => g.defeated);

  return (
    <div className="table-surface flex h-[100dvh] w-full flex-col overflow-hidden select-none">
      {layoutMode === 'iphone' ? (
        <MobileTabletop
          state={gameState}
          viewedPlayerIndex={viewedPlayerIndex}
          undoCount={undoStack.length}
          roomCode={roomCode}
          onToggleLayoutMode={handleToggleLayoutMode}
          onUndo={handleUndo}
          onOpenSave={() => {
            handleQuickSave();
            setSaveModalOpen(true);
          }}
          onOpenRules={() => setReferenceOpen(true)}
          onOpenLog={() => setLogOpen((v) => !v)}
          onOpenOnline={() => setOnlineModalOpen(true)}
          onOpenSetup={() => setGameState(null)}
          onSetPhase={setPhase}
          onAdvancePhaseOrTurn={advancePhaseOrTurn}
          onSelectViewedPlayer={setViewedPlayerIndex}
          onSetActivePlayer={(idx) =>
            mutateState(`Switched active turn to P${idx + 1}`, (s) => ({
              ...s,
              activePlayerIndex: idx,
            }))
          }
          onInspect={setInspectTarget}
          onOpenPile={setOpenPile}
          onFlipGateBoss={handleFlipGateBoss}
          onAdjustBossDamage={handleAdjustBossDamage}
          onToggleBossToken={handleToggleBossToken}
          onAdvanceGate={handleAdvanceGate}
          onMoveGateCard={handleMoveGateCard}
          onRevealMinion={handleRevealMinion}
          onShuffleMinionDeck={handleShuffleMinionDeck}
          onAdjustMinionDamage={handleAdjustMinionDamage}
          onDefeatMinion={handleDefeatMinion}
          onReturnMinionToDeck={handleReturnMinionToDeck}
          onAdjustMinionToken={handleAdjustMinionToken}
          onDealToRiver={handleDealToRiver}
          onDrawToHand={handleDrawToHand}
          onRevealSoulCards={handleRevealSoulCards}
          onShredSoulCards={handleShredSoulCards}
          onShuffleSoulDeck={handleShuffleSoulDeck}
          onReshuffleDiscardIntoDeck={handleReshuffleDiscardIntoDeck}
          onRecycleLost={handleRecycleLost}
          onToggleRiverSelect={handleToggleRiverSelect}
          onClearRiverSelection={handleClearRiverSelection}
          onResolveRiverUsedAndLost={handleResolveRiverUsedAndLost}
          onApplyTokenToRiverCard={handleApplyTokenToRiverCard}
          onRemoveTokenFromRiverCard={handleRemoveTokenFromRiverCard}
          onMoveRiverCard={handleMoveRiverCard}
          onSwapRiverWithDeckTop={handleSwapRiverWithDeckTop}
          onFlipCharacterSide={handleFlipCharacterSide}
          onAdjustPlayerDamage={handleAdjustPlayerDamage}
          onClearPlayerDamage={handleClearPlayerDamage}
          onAdjustPlayerToken={handleAdjustPlayerToken}
          onGiveTokenToTeammate={handleGiveTokenToTeammate}
          onPlacePenance={handlePlacePenance}
          onFlipPenance={handleFlipPenance}
          onAdjustAbilityToken={handleAdjustAbilityToken}
          onSetUpgrade={handleSetUpgrade}
          onMoveHandCard={handleMoveHandCard}
          onMoveBankCard={handleMoveBankCard}
          onDiscardEntireBank={handleDiscardEntireBank}
        />
      ) : (
        <>
          {/* COMPACT TOP CONTROL BAR */}
          <header className="flex h-11 shrink-0 items-center justify-between gap-4 overflow-x-auto border-b border-[#3a2e23] bg-[#14100d]/95 px-3">
            {/* Left: Title + Turn & Phase Manual Tracker */}
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <span className="font-display text-sm font-extrabold tracking-wider text-amber-200 whitespace-nowrap shrink-0">
                DRAWING DEAD
              </span>

              <button
                type="button"
                onClick={handleToggleLayoutMode}
                className="flex items-center gap-1 rounded-md border border-amber-700/50 bg-[#251d17] px-2 py-1 text-xs font-semibold text-amber-200 hover:bg-[#33271e] whitespace-nowrap shrink-0"
                title="Switch to iPhone Portrait Mode"
              >
                <Smartphone className="h-3.5 w-3.5 text-amber-400" />
                <span>iPhone Mode</span>
              </button>

              <div className="flex items-center gap-1.5 rounded-lg bg-[#1d1713] px-2 py-0.5 border border-[#32271e]">
                <span className="font-mono-num text-[11px] font-bold text-[#e6d8c3] pr-1.5 border-r border-[#3a2e23] whitespace-nowrap">
                  Turn {gameState.turnNumber}
                </span>
                {PHASES.map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setPhase(ph.id)}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      gameState.phase === ph.id
                        ? 'bg-amber-700 text-white'
                        : 'text-[#a8957a] hover:text-[#f3ece0]'
                    }`}
                  >
                    {ph.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={advancePhaseOrTurn}
                  className="ml-1 flex items-center gap-0.5 rounded bg-[#2e241d] px-2 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-[#3e3026] whitespace-nowrap"
                  title="Advance Phase or Start Next Turn"
                >
                  <span>{gameState.phase === 'cleanup' ? 'Next Turn' : 'Next'}</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Right: Tabletop Tools */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                className="flex items-center gap-1 rounded-md bg-[#221b16] px-2.5 py-1 text-xs font-semibold text-[#e6d8c3] hover:bg-[#31271f] disabled:opacity-35 whitespace-nowrap"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>

              <button
                type="button"
                onClick={() => setLogOpen((v) => !v)}
                className="flex items-center gap-1 rounded-md bg-[#221b16] px-2.5 py-1 text-xs font-semibold text-[#e6d8c3] hover:bg-[#31271f] whitespace-nowrap"
              >
                <ScrollText className="h-3.5 w-3.5 text-amber-400" />
                <span>Log</span>
              </button>

              <button
                type="button"
                onClick={() => setReferenceOpen(true)}
                className="flex items-center gap-1 rounded-md bg-[#221b16] px-2.5 py-1 text-xs font-semibold text-[#e6d8c3] hover:bg-[#31271f] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                <span>Rules</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleQuickSave();
                  setSaveModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-md bg-[#221b16] px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-[#31271f] whitespace-nowrap"
                title="Save progress on device or export/load save file"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={() => setOnlineModalOpen(true)}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                  roomCode
                    ? 'bg-emerald-900/80 text-emerald-100 border border-emerald-700'
                    : 'bg-[#221b16] text-[#e6d8c3] hover:bg-[#31271f]'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{roomCode ? `Room: ${roomCode}` : 'Online'}</span>
              </button>

              <button
                type="button"
                onClick={() => setGameState(null)}
                className="flex items-center gap-1 rounded-md bg-[#2b211a] px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-[#3b2e24] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Setup</span>
              </button>
            </div>
          </header>

          {/* MIDDLE ARENA (Gates, Boss, Minions, Soul Deck, Piles, River) */}
          <ArenaSection
            state={gameState}
            viewedPlayerIndex={viewedPlayerIndex}
            onInspect={setInspectTarget}
            onOpenPile={setOpenPile}
            onFlipGateBoss={handleFlipGateBoss}
            onAdjustBossDamage={handleAdjustBossDamage}
            onToggleBossToken={handleToggleBossToken}
            onAdvanceGate={handleAdvanceGate}
            onMoveGateCard={handleMoveGateCard}
            onRevealMinion={handleRevealMinion}
            onShuffleMinionDeck={handleShuffleMinionDeck}
            onAdjustMinionDamage={handleAdjustMinionDamage}
            onDefeatMinion={handleDefeatMinion}
            onReturnMinionToDeck={handleReturnMinionToDeck}
            onAdjustMinionToken={handleAdjustMinionToken}
            onDealToRiver={handleDealToRiver}
            onDrawToHand={handleDrawToHand}
            onRevealSoulCards={handleRevealSoulCards}
            onShredSoulCards={handleShredSoulCards}
            onShuffleSoulDeck={handleShuffleSoulDeck}
            onReshuffleDiscardIntoDeck={handleReshuffleDiscardIntoDeck}
            onRecycleLost={handleRecycleLost}
            onToggleRiverSelect={handleToggleRiverSelect}
            onClearRiverSelection={handleClearRiverSelection}
            onResolveRiverUsedAndLost={handleResolveRiverUsedAndLost}
            onApplyTokenToRiverCard={handleApplyTokenToRiverCard}
            onRemoveTokenFromRiverCard={handleRemoveTokenFromRiverCard}
            onMoveRiverCard={handleMoveRiverCard}
            onSwapRiverWithDeckTop={handleSwapRiverWithDeckTop}
          />

          {/* BOTTOM PLAYER DOCK (Character, Tokens, Hand, Bank, Text-Only Abilities) */}
          <PlayerDock
            state={gameState}
            viewedPlayerIndex={viewedPlayerIndex}
            onSelectViewedPlayer={setViewedPlayerIndex}
            onSetActivePlayer={(idx) =>
              mutateState(`Switched active turn to P${idx + 1}`, (s) => ({
                ...s,
                activePlayerIndex: idx,
              }))
            }
            onInspect={setInspectTarget}
            onFlipCharacterSide={handleFlipCharacterSide}
            onAdjustPlayerDamage={handleAdjustPlayerDamage}
            onClearPlayerDamage={handleClearPlayerDamage}
            onAdjustPlayerToken={handleAdjustPlayerToken}
            onGiveTokenToTeammate={handleGiveTokenToTeammate}
            onPlacePenance={handlePlacePenance}
            onFlipPenance={handleFlipPenance}
            onAdjustAbilityToken={handleAdjustAbilityToken}
            onSetUpgrade={handleSetUpgrade}
            onMoveHandCard={handleMoveHandCard}
            onMoveBankCard={handleMoveBankCard}
            onDiscardEntireBank={handleDiscardEntireBank}
          />
        </>
      )}

      {/* MODALS & DRAWERS */}
      <InspectModal
        target={inspectTarget}
        state={gameState}
        onClose={() => setInspectTarget(null)}
      />

      <PileBrowserModal
        pile={openPile}
        state={gameState}
        onClose={() => setOpenPile(null)}
        onMoveSoulCard={handleMoveSoulFromPile}
        onShufflePile={handleShufflePile}
        onMoveMinionFromDiscard={handleMoveMinionFromDiscard}
      />

      <RevealedTrayModal
        cards={gameState.revealedTray}
        river={gameState.river}
        onMoveRevealed={handleMoveRevealed}
        onDiscardAllRevealed={handleDiscardAllRevealed}
        onClose={() => {
          // Return unmoved revealed cards to top of deck if closed via X
          mutateState('Returned revealed cards to Soul Deck top', (s) => ({
            ...s,
            soulDeck: [...s.revealedTray, ...s.soulDeck],
            revealedTray: [],
          }));
        }}
      />

      <ReferenceModal open={referenceOpen} onClose={() => setReferenceOpen(false)} />

      <OnlineRoomModal
        open={onlineModalOpen}
        roomCode={roomCode}
        connected={sseConnected}
        onCreateRoom={createOnlineRoom}
        onJoinRoom={joinOnlineRoom}
        onLeaveRoom={leaveOnlineRoom}
        onClose={() => setOnlineModalOpen(false)}
      />

      <SaveLoadModal
        open={saveModalOpen}
        currentState={gameState}
        lastSavedAt={lastSavedAt}
        slots={saveSlots}
        onQuickSave={handleQuickSave}
        onSaveNewSlot={handleSaveNewSlot}
        onLoadSlot={handleLoadSlot}
        onOverwriteSlot={handleOverwriteSlot}
        onDeleteSlot={handleDeleteSlot}
        onExportFile={handleExportFile}
        onImportFile={handleImportFile}
        onClose={() => setSaveModalOpen(false)}
      />

      {/* ACTION LOG DRAWER */}
      {logOpen && (
        <div className="fixed left-3 right-3 sm:left-auto sm:right-3 top-13 z-40 flex max-h-[65dvh] sm:w-80 flex-col rounded-xl border border-[#4a3b2c] bg-[#181310]/95 p-3 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#32271e] pb-2">
            <span className="font-display text-sm font-bold text-[#f3ece0]">Tabletop Log</span>
            <button
              type="button"
              onClick={() => setLogOpen(false)}
              className="rounded p-1 text-[#cbbba2] hover:bg-[#2b221b]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs">
            {gameState.logs.map((entry) => (
              <div key={entry.id} className="border-b border-[#261e17] pb-1 text-[#d4c4ab]">
                <span className="mr-1.5 font-mono-num text-[10px] text-[#8c7a62]">
                  {entry.time}
                </span>
                <span>{entry.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {allGatesCleared && !victoryDismissed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-xl border-2 border-amber-500 bg-[#1a1512] p-6 text-center shadow-2xl">
            <Trophy className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-3 font-display text-2xl font-extrabold text-amber-200">
              ESCAPED PURGATORY
            </h2>
            <p className="mt-2 text-sm text-[#d4c4ab]">
              All 3 Gates unlocked and Bosses defeated in {gameState.turnNumber} turns!
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setVictoryDismissed(true)}
                className="flex-1 rounded-lg bg-[#2e241d] py-2.5 text-xs font-semibold text-[#f3ece0] hover:bg-[#3d3027]"
              >
                Inspect Table
              </button>
              <button
                type="button"
                onClick={() => setGameState(null)}
                className="flex-1 rounded-lg bg-amber-700 py-2.5 text-xs font-bold text-white hover:bg-amber-600"
              >
                New Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
