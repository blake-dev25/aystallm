import type { ModelLoadProgress } from './inference-worker-messages.ts';

function concatenateChunks(
  chunks: readonly Uint8Array[],
  byteLength: number
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function downloadWithProgress(
  url: string,
  onProgress: (progress: ModelLoadProgress) => void
): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url);
  if (!response.ok || response.body === null) {
    throw new Error(`${url} could not be downloaded (HTTP ${response.status}).`);
  }
  const contentLength = Number(response.headers.get('content-length'));
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    chunks.push(read.value);
    loadedBytes += read.value.byteLength;
    onProgress({ loadedBytes, totalBytes: contentLength });
  }
  return concatenateChunks(chunks, loadedBytes);
}
