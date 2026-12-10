export class PromiseTimeoutError extends Error {}

export function settleWithinMilliseconds<Value>(
  promise: Promise<Value>,
  milliseconds: number,
  timeoutMessage: string
): Promise<Value> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new PromiseTimeoutError(timeoutMessage)), milliseconds);
    void promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}
