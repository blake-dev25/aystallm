export type RandomFraction = () => number;

const UINT32_RANGE = 2 ** 32;

export function randomFractionFromCrypto(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / UINT32_RANGE;
}

export function shuffleRandomly<Item>(
  items: readonly Item[],
  randomFraction: RandomFraction
): Item[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(randomFraction() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}
