export function accessLocalStorage<Result>(
  access: (storage: Storage) => Result,
  fallback: Result
): Result {
  try {
    return access(localStorage);
  } catch {
    return fallback;
  }
}
