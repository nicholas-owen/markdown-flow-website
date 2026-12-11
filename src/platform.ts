/** True on macOS, iPadOS and iOS, where shortcuts use ⌘ instead of Ctrl. */
export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** Label for the primary shortcut modifier: "⌘" on Apple platforms, "Ctrl" elsewhere. */
export const MOD_KEY = isApplePlatform() ? "⌘" : "Ctrl";

/** Formats a shortcut such as "K" as "Ctrl+K" or "⌘K". */
export function shortcut(key: string): string {
  return MOD_KEY === "⌘" ? `⌘${key}` : `Ctrl+${key}`;
}
