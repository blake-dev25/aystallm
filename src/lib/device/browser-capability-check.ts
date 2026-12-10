export function canRunModelInThisBrowser(): boolean {
  return typeof Worker !== 'undefined' && typeof WebAssembly === 'object';
}
