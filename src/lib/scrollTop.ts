const listeners = new Set<() => void>();

/** Pressing the active tab again brings its screen back to the top. */
export const scrollTop = {
  emit: () => listeners.forEach((listener) => listener()),
  listen(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
