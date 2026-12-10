import type { ModelLoadProgress } from './inference-worker-messages.ts';
import { Q4_MODEL_FILE_PATHS } from './model-cache.ts';

const LOAD_PROGRESS_INTERVAL_MILLISECONDS = 100;

export type ModelLoadProgressTracker = {
  recordFileProgress(file: string, progress: ModelLoadProgress): void;
  reportNow(): void;
};

function isQ4ModelFile(file: string): boolean {
  return Q4_MODEL_FILE_PATHS.some((path) => path === file);
}

function resolveFileTotalBytes({ loadedBytes, totalBytes }: ModelLoadProgress): number {
  return Number.isFinite(totalBytes) ? Math.max(totalBytes, loadedBytes) : loadedBytes;
}

export function summarizeLoadProgress(
  progressByFile: ReadonlyMap<string, ModelLoadProgress>,
  q4ModelFileBytes: number
): ModelLoadProgress {
  let loadedBytes = 0;
  let seenTotalBytes = 0;
  let seenQ4ModelFileBytes = 0;
  for (const [file, fileProgress] of progressByFile) {
    const fileTotalBytes = resolveFileTotalBytes(fileProgress);
    loadedBytes += fileProgress.loadedBytes;
    seenTotalBytes += fileTotalBytes;
    if (isQ4ModelFile(file)) {
      seenQ4ModelFileBytes += fileTotalBytes;
    }
  }
  const unseenQ4ModelFileBytes = Math.max(0, q4ModelFileBytes - seenQ4ModelFileBytes);
  return { loadedBytes, totalBytes: seenTotalBytes + unseenQ4ModelFileBytes };
}

export function createModelLoadProgressTracker(
  q4ModelFileBytes: number,
  report: (progress: ModelLoadProgress) => void
): ModelLoadProgressTracker {
  const progressByFile = new Map<string, ModelLoadProgress>();
  let lastReportedAt = Number.NEGATIVE_INFINITY;

  function reportNow(): void {
    lastReportedAt = performance.now();
    report(summarizeLoadProgress(progressByFile, q4ModelFileBytes));
  }

  return {
    recordFileProgress(file, progress) {
      progressByFile.set(file, progress);
      if (performance.now() - lastReportedAt >= LOAD_PROGRESS_INTERVAL_MILLISECONDS) {
        reportNow();
      }
    },
    reportNow
  };
}
