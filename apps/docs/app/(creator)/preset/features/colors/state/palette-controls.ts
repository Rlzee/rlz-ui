import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import type { PaletteHarmony, PaletteMode } from "@creator/features/colors/lib/palette";

type Locks = Record<PaletteMode, string[]>;
type LockState = { presetId: string; locks: Locks };
const emptyLocks: Locks = { light: [], dark: [] };
const unavailableStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};
const lockStorage = createJSONStorage<LockState>(() => {
  try {
    return typeof window === "undefined"
      ? unavailableStorage
      : window.localStorage;
  } catch {
    return unavailableStorage;
  }
});
const lockStateAtom = atomWithStorage<LockState>(
  "rlz-creator-palette-locks-v1",
  { presetId: "", locks: emptyLocks },
  {
    ...lockStorage,
    getItem(key, initial) {
      try {
        return lockStorage.getItem(key, initial);
      } catch {
        return initial;
      }
    },
    setItem(key, value) {
      try {
        lockStorage.setItem(key, value);
      } catch {
        /* Locks still work for this session when storage is unavailable or full. */
      }
    },
    removeItem(key) {
      try {
        lockStorage.removeItem(key);
      } catch {
        /* Storage restrictions must not break the editor. */
      }
    },
  }
);

/** Generation preferences are UI state, not exported design or undo history. */
export const paletteHarmonyAtom = atom<PaletteHarmony>("tinted");
export const paletteSeedAtom = atom("#8b5cf6");
export const paletteEditModeAtom = atom<PaletteMode>("light");
export const paletteSyncPreviewAtom = atom(true);

export const paletteLocksAtom = atom((get) => {
  const state = get(lockStateAtom);
  if (
    !state ||
    typeof state !== "object" ||
    !state.locks ||
    !Array.isArray(state.locks.light) ||
    !Array.isArray(state.locks.dark) ||
    ![...state.locks.light, ...state.locks.dark].every(
      (key) => typeof key === "string"
    )
  )
    return emptyLocks;
  return state.presetId === get(presetBuilderAtom).id
    ? state.locks
    : emptyLocks;
});

export const setPaletteLockAtom = atom(
  null,
  (get, set, mode: PaletteMode, vars: readonly string[], locked: boolean) => {
    const preset = get(presetBuilderAtom);
    const available = new Set(
      preset.colors.flatMap((section) =>
        section.tokens.map((token) => token.cssVar)
      )
    );
    const keys = vars.filter((key) => available.has(key));
    const current = get(paletteLocksAtom);
    const next = new Set(current[mode]);
    for (const key of keys) {
      if (locked) next.add(key);
      else next.delete(key);
    }
    set(lockStateAtom, {
      presetId: preset.id,
      locks: { ...current, [mode]: [...next] },
    });
  }
);
