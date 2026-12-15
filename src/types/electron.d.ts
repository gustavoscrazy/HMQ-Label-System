export interface HmqUpdaterStatusPayload {
  status:
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'installing'
    | 'error';
  version?: string;
  currentVersion?: string;
  percent?: number;
  transferred?: number;
  total?: number;
  message?: string;
  manual?: boolean;
  mode?: 'installer' | 'portable';
}

export interface HmqUpdaterCheckResult {
  ok?: boolean;
  skipped?: boolean;
  reason?: string;
  busy?: boolean;
  alreadyDownloaded?: boolean;
  available?: boolean;
  version?: string;
}

export interface HmqUpdaterBridge {
  getVersion: () => Promise<string>;
  checkForUpdates: (options?: { manual?: boolean }) => Promise<HmqUpdaterCheckResult>;
  downloadUpdate: () => Promise<{ ok?: boolean; skipped?: boolean }>;
  installUpdate: () => Promise<{ ok?: boolean; skipped?: boolean }>;
  onStatus: (callback: (payload: HmqUpdaterStatusPayload) => void) => () => void;
}

declare global {
  const __APP_VERSION__: string;

  interface Window {
    hmqUpdater?: HmqUpdaterBridge;
  }
}

export {};
