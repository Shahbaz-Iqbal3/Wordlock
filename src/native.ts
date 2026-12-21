import { Capacitor, registerPlugin } from "@capacitor/core";
export type AppInfo = { id: string; name: string };
export type Status = { enabled: boolean; blocked: string[] };
export const isNative = Capacitor.isNativePlatform();
export const Native = registerPlugin<{
  getStatus(): Promise<Status>;
  getApps(): Promise<{ apps: AppInfo[] }>;
  setBlocked(o: { ids: string[] }): Promise<void>;
  setDone(o: { date: string }): Promise<void>;
  openAccessibilitySettings(): Promise<void>;
}>("WordLock");
