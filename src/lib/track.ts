import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Playback position kept outside React. Each part of the screen subscribes to the piece it shows,
 * so a frame of the animation never re-renders the whole simulation.
 */
export type Track<T> = { get: () => T; subscribe: (listener: () => void) => () => void };

export function createTrack(initial = 0): Track<number> & { set: (value: number) => void } {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Re-renders only when the picked value changes, so pick numbers or strings. */
export function useTrack<T, R extends string | number | boolean | undefined>(track: Track<T>, pick: (value: T) => R): R {
  const read = () => pick(track.get());
  return useSyncExternalStore(track.subscribe, read, read);
}

/** Follows a moving value at most `perSecond` times a second. */
export function useSampledTrack<T>(track: Track<T>, perSecond: number): T {
  const [value, setValue] = useState(track.get);
  useEffect(() => {
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      timer = undefined;
      last = Date.now();
      setValue(() => track.get());
    };
    update();
    const stop = track.subscribe(() => {
      // The trailing update makes sure the final position is shown.
      timer ??= setTimeout(update, Math.max(0, 1000 / perSecond - (Date.now() - last)));
    });
    return () => {
      stop();
      if (timer) clearTimeout(timer);
    };
  }, [track, perSecond]);
  return value;
}
