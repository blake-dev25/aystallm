import type { CandidateModel } from '../inference/candidate-models.ts';

export type DeviceMemoryVerdict = 'enough' | 'too-little' | 'unknown';

export function readReportedDeviceMemoryGigabytes(): number | null {
  return 'deviceMemory' in navigator && typeof navigator.deviceMemory === 'number'
    ? navigator.deviceMemory
    : null;
}

export function judgeDeviceMemory(
  reportedGigabytes: number | null,
  model: CandidateModel
): DeviceMemoryVerdict {
  if (reportedGigabytes === null) {
    return 'unknown';
  }
  return reportedGigabytes < model.minimumDeviceMemoryGigabytes ? 'too-little' : 'enough';
}

export function describeMemoryRequirement(model: CandidateModel): string {
  return `Sorry, this website requires at least ${model.minimumDeviceMemoryGigabytes} GB RAM to safely run (it uses ~${model.approximateLoadingMemoryGigabytes}GB during loading). Please open it on a desktop computer with enough RAM to play.`;
}
