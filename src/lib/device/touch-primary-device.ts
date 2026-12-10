export function isTouchPrimaryDevice(): boolean {
  return matchMedia('(pointer: coarse) and (hover: none)').matches;
}
