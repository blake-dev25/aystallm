const BYTES_PER_MEGABYTE = 1_000_000;
const BYTES_PER_GIGABYTE = 1_000_000_000;

export function formatDownloadSize(bytes: number): string {
  return bytes < BYTES_PER_GIGABYTE
    ? formatMegabytes(bytes)
    : `${(bytes / BYTES_PER_GIGABYTE).toFixed(1)} GB`;
}

export function formatMegabytes(bytes: number): string {
  return `${Math.round(bytes / BYTES_PER_MEGABYTE).toLocaleString('en-US')} MB`;
}
