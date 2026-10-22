import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exampleProducts } from "../../src/lib/calculator";
import {
  clearHistory,
  loadDraft,
  loadHistory,
  removeHistory,
  saveDraft,
  saveHistory,
  backupDraft,
} from "../../src/lib/storage";

beforeEach(async () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  await clearHistory();
});
afterEach(() => vi.unstubAllGlobals());
describe("IndexedDB local storage", () => {
  it("round-trips a comparison draft", async () => {
    const products = exampleProducts();
    await saveDraft(products);
    expect(await loadDraft()).toEqual(products);
  });
  it("restores the latest unfinished input before the debounced IndexedDB write", async () => {
    await saveDraft(exampleProducts());
    const edited = exampleProducts();
    edited[0].price = "123";
    edited[0].quantity = "1,";
    backupDraft(edited);
    expect(await loadDraft()).toEqual(edited);
    await saveDraft(edited);
    expect(localStorage.getItem("bandingin-draft-backup")).toBeNull();
  });
  it("ignores a corrupt backup and preserves the existing IndexedDB draft", async () => {
    await saveDraft(exampleProducts());
    localStorage.setItem("bandingin-draft-backup", "bad json");
    expect(await loadDraft()).toEqual(exampleProducts());
  });
  it("ignores malformed drafts", async () => {
    await saveDraft([]);
    expect(await loadDraft()).toBeUndefined();
  });
  it("saves, sorts newest first, and removes comparisons", async () => {
    await saveHistory({ id: "old", savedAt: 1, products: exampleProducts() });
    await saveHistory({ id: "new", savedAt: 2, products: exampleProducts() });
    expect((await loadHistory()).map((entry) => entry.id)).toEqual([
      "new",
      "old",
    ]);
    await removeHistory("old");
    expect((await loadHistory()).map((entry) => entry.id)).toEqual(["new"]);
  });
  it("keeps at most 50 newest entries", async () => {
    for (let index = 0; index < 52; index++)
      await saveHistory({
        id: `entry-${index}`,
        savedAt: index,
        products: exampleProducts(),
      });
    const entries = await loadHistory();
    expect(entries).toHaveLength(50);
    expect(entries.at(-1)?.id).toBe("entry-2");
  });
  it("clears saved history without deleting the draft", async () => {
    await saveDraft(exampleProducts());
    await saveHistory({ id: "saved", savedAt: 1, products: exampleProducts() });
    await clearHistory();
    expect(await loadHistory()).toEqual([]);
    expect(await loadDraft()).toEqual(exampleProducts());
  });
});
