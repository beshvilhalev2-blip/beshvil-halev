"use client";

import { useSyncExternalStore } from "react";
import type { PlannerState, PlannerTrip } from "@/lib/trip-planner/types";

const STORAGE_KEY = "beshvil-halev-trip-planner";

const EMPTY_STATE: PlannerState = {
  version: 1,
  trips: [],
  activeTripId: null,
  visited: {},
  customPlaces: [],
};

let cache: PlannerState | null = null;
const listeners = new Set<() => void>();

function load(): PlannerState {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as PlannerState | null;
    return parsed?.version === 1 ? { ...EMPTY_STATE, ...parsed } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

function getSnapshot(): PlannerState {
  cache ??= load();
  return cache;
}

export function updatePlanner(change: (state: PlannerState) => PlannerState): boolean {
  cache = change(getSnapshot());
  let saved = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    saved = false;
  }
  listeners.forEach((listener) => listener());
  return saved;
}

export function updateTrip(id: string, change: (trip: PlannerTrip) => PlannerTrip) {
  updatePlanner((state) => ({
    ...state,
    trips: state.trips.map((trip) => (trip.id === id ? change(trip) : trip)),
  }));
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePlannerState(): PlannerState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_STATE);
}

/** False during server render and hydration, so nothing flashes before saved data loads. */
export function usePlannerReady(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}
