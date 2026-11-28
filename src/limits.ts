import type { Signal } from "./analyze";

export type MySignal = Signal & { country: string; at: number; sent: boolean };

/** One signal per item per week from each device: keeps the network fair, with no ID needed. */
export const SHARE_EVERY_DAYS = 7;

export function sharedRecently(mine: MySignal[], item: string, now = Date.now()): boolean {
  return mine.some((m) => m.item === item && now - m.at < SHARE_EVERY_DAYS * 86_400_000);
}
