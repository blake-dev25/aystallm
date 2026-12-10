export function accessSessionStorage<Result>(
  access: (storage: Storage) => Result,
  fallback: Result
): Result {
  try {
    return access(sessionStorage);
  } catch {
    return fallback;
  }
}
