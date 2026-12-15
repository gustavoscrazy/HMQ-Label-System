export interface HmqUpdaterStatusPayload {
  status:
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'error';
  version?: string;
  percent?: number;
  message?: string;
}

export interface HmqUpdaterBridge {
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  onStatus: (callback: (payload: HmqUpdaterStatusPayload) => void) => () => void;
}

declare global {
  interface Window {
    hmqUpdater?: HmqUpdaterBridge;
  }
}

export {};
