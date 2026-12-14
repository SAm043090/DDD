import { ALL_CHARACTERS } from '../data/cards';
import { GameState } from '../types/game';
import { getActiveGateIndex } from './gameFactory';

export const AUTOSAVE_KEY = 'drawing_dead_table_v1';
export const SAVESLOTS_KEY = 'drawing_dead_saves_v1';

export interface SavedEnvelope {
  state: GameState;
  viewedPlayerIndex: 0 | 1;
  savedAt: string;
}

export interface SaveSlot {
  id: string;
  name: string;
  savedAt: string;
  summary: string;
  state: GameState;
  viewedPlayerIndex: 0 | 1;
}

export function buildSaveSummary(state: GameState): string {
  const names = state.players
    .map((p) => ALL_CHARACTERS.find((c) => c.id === p.characterId)?.name ?? p.characterId)
    .join(' & ');
  const gateIdx = getActiveGateIndex(state.gateStack) + 1;
  return `${names} · ${state.difficulty.toUpperCase()} · Turn ${state.turnNumber} · Gate ${gateIdx}/3`;
}

export function saveAutosave(state: GameState, viewedPlayerIndex: 0 | 1): string | null {
  try {
    const savedAt = new Date().toISOString();
    const payload: SavedEnvelope = { state, viewedPlayerIndex, savedAt };
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
    return savedAt;
  } catch {
    return null;
  }
}

export function loadAutosave(): SavedEnvelope | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Support both legacy raw GameState and new SavedEnvelope
    if (parsed && parsed.state && parsed.state.gameStarted) {
      return parsed as SavedEnvelope;
    }
    if (parsed && parsed.gameStarted) {
      return {
        state: parsed as GameState,
        viewedPlayerIndex: parsed.activePlayerIndex ?? 0,
        savedAt: new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function listSaveSlots(): SaveSlot[] {
  try {
    const raw = localStorage.getItem(SAVESLOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SaveSlot[]) : [];
  } catch {
    return [];
  }
}

export function writeSaveSlots(slots: SaveSlot[]): void {
  try {
    localStorage.setItem(SAVESLOTS_KEY, JSON.stringify(slots));
  } catch {
    // ignore storage quota error
  }
}

export function createSaveSlot(
  name: string,
  state: GameState,
  viewedPlayerIndex: 0 | 1
): SaveSlot[] {
  const existing = listSaveSlots();
  const slot: SaveSlot = {
    id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || buildSaveSummary(state),
    savedAt: new Date().toISOString(),
    summary: buildSaveSummary(state),
    state,
    viewedPlayerIndex,
  };
  const next = [slot, ...existing].slice(0, 12);
  writeSaveSlots(next);
  return next;
}

export function overwriteSaveSlot(
  slotId: string,
  state: GameState,
  viewedPlayerIndex: 0 | 1
): SaveSlot[] {
  const existing = listSaveSlots();
  const next = existing.map((s) =>
    s.id === slotId
      ? {
          ...s,
          savedAt: new Date().toISOString(),
          summary: buildSaveSummary(state),
          state,
          viewedPlayerIndex,
        }
      : s
  );
  writeSaveSlots(next);
  return next;
}

export function deleteSaveSlot(slotId: string): SaveSlot[] {
  const next = listSaveSlots().filter((s) => s.id !== slotId);
  writeSaveSlots(next);
  return next;
}
