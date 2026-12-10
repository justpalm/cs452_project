// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
const TUTORIAL_STORAGE_PREFIX = "gospel-library-tutorial-completed:";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function getTutorialStorageKey(userId: string): string {
  return `${TUTORIAL_STORAGE_PREFIX}${userId}`;
}

export function readLocalTutorialCompleted(
  userId: string,
  storage: StorageLike | null | undefined = typeof window !== "undefined"
    ? window.localStorage
    : null,
): boolean {
  if (!userId || !storage) return false;
  try {
    return storage.getItem(getTutorialStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function writeLocalTutorialCompleted(
  userId: string,
  storage: StorageLike | null | undefined = typeof window !== "undefined"
    ? window.localStorage
    : null,
): void {
  if (!userId || !storage) return;
  try {
    storage.setItem(getTutorialStorageKey(userId), "1");
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
}

export function resolveInitialTutorialOpen(options: {
  userId: string;
  serverCompleted: boolean;
  storage?: StorageLike | null;
}): boolean {
  if (!options.userId || options.serverCompleted) return false;
  return !readLocalTutorialCompleted(options.userId, options.storage);
}
