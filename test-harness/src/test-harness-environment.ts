import { readReportedDeviceMemoryGigabytes } from '#lib/device/device-memory-check.ts';

export type WebGpuAdapterDescription = {
  vendor: string;
  architecture: string;
  device: string;
  description: string;
  isFallbackAdapter: boolean;
};

export type BrowserEnvironment = {
  userAgent: string;
  webGpuAvailable: boolean;
  webGpuAdapter: WebGpuAdapterDescription | null;
  crossOriginIsolated: boolean;
  logicalProcessorCount: number;
  deviceMemoryGigabytes: number | null;
};

async function describeWebGpuAdapter(): Promise<WebGpuAdapterDescription | null> {
  if (!('gpu' in navigator)) {
    return null;
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    return null;
  }
  const { vendor, architecture, device, description, isFallbackAdapter } = adapter.info;
  return { vendor, architecture, device, description, isFallbackAdapter };
}

export async function readBrowserEnvironment(): Promise<BrowserEnvironment> {
  return {
    userAgent: navigator.userAgent,
    webGpuAvailable: 'gpu' in navigator,
    webGpuAdapter: await describeWebGpuAdapter(),
    crossOriginIsolated: globalThis.crossOriginIsolated,
    logicalProcessorCount: navigator.hardwareConcurrency,
    deviceMemoryGigabytes: readReportedDeviceMemoryGigabytes()
  };
}
