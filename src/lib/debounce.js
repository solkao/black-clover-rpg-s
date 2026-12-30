export function createDebouncedFn(fn, delayMs = 700) {
  let timer = null;
  let lastArgs = null;

  const debounced = (...args) => {
    lastArgs = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      const toRun = lastArgs;
      lastArgs = null;
      fn(...toRun);
    }, delayMs);
  };

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (timer && lastArgs) {
      clearTimeout(timer);
      timer = null;
      const toRun = lastArgs;
      lastArgs = null;
      fn(...toRun);
    }
  };

  return debounced;
}
