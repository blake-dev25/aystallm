import { accessSessionStorage } from '../storage/session-storage-access.ts';

const ACTIVE_MODEL_STORAGE_KEY = 'aystallm:active-model';
const CRASHED_MODELS_STORAGE_KEY = 'aystallm:crashed-models';

export type ModelCrashHistory = {
  previousPageCrashed: boolean;
  crashedModelIds: readonly string[];
};

function parseModelIds(json: string | null): string[] {
  if (json === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

export function markModelActivityStarted(modelId: string): void {
  accessSessionStorage((storage) => storage.setItem(ACTIVE_MODEL_STORAGE_KEY, modelId), undefined);
}

export function markModelActivityEnded(): void {
  accessSessionStorage((storage) => storage.removeItem(ACTIVE_MODEL_STORAGE_KEY), undefined);
}

export function recordCrashOfPreviousPage(): ModelCrashHistory {
  return accessSessionStorage<ModelCrashHistory>(
    (storage) => {
      const previouslyCrashedModelIds = parseModelIds(storage.getItem(CRASHED_MODELS_STORAGE_KEY));
      const activeModelId = storage.getItem(ACTIVE_MODEL_STORAGE_KEY);
      if (activeModelId === null) {
        return { previousPageCrashed: false, crashedModelIds: previouslyCrashedModelIds };
      }
      const crashedModelIds = [...new Set([...previouslyCrashedModelIds, activeModelId])];
      storage.setItem(CRASHED_MODELS_STORAGE_KEY, JSON.stringify(crashedModelIds));
      storage.removeItem(ACTIVE_MODEL_STORAGE_KEY);
      return { previousPageCrashed: true, crashedModelIds };
    },
    { previousPageCrashed: false, crashedModelIds: [] }
  );
}
