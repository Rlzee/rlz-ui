"use client";

import { useMemo } from "react";
import { atom, useAtomValue, useStore, type Atom } from "jotai";

/** Keep a panel's last snapshot and local UI state without observing hidden work. */
export function useVisibleAtom<T>(source: Atom<T>, visible: boolean): T {
  const store = useStore();
  const observed = useMemo(
    () => visible ? source : atom(store.get(source)),
    [source, store, visible]
  );
  return useAtomValue(observed);
}
