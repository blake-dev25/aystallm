export function waitUnlessAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const rejectOnAbort = (): void => reject(signal.reason);
    signal.addEventListener('abort', rejectOnAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', rejectOnAbort));
  });
}
