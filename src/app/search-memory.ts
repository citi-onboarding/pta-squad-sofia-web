// The last search of each screen, only in the app's memory: a reload starts
// empty, nothing goes to browser storage or the address, and the session clears
// it when it ends.
export type SearchMemory = {
  get(screen: string): string;
  set(screen: string, text: string): void;
  clear(): void;
};

export function createSearchMemory(): SearchMemory {
  const texts = new Map<string, string>();

  return {
    get: (screen) => texts.get(screen) ?? "",
    set: (screen, text) => void texts.set(screen, text),
    clear: () => texts.clear(),
  };
}
