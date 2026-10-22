import { isProduct, type Product } from "./calculator";

export interface HistoryEntry {
  id: string;
  savedAt: number;
  products: Product[];
}
const DATABASE = "bandingin-local";
const BACKUP_KEY = "bandingin-draft-backup";
let connection: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("history", { keyPath: "id" });
      request.result.createObjectStore("settings");
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        connection = undefined;
      };
      resolve(request.result);
    };
    request.onerror = () => {
      connection = undefined;
      reject(request.error);
    };
    request.onblocked = () => {
      connection = undefined;
      reject(new Error("Penyimpanan sedang digunakan tab lain."));
    };
  });
  return connection;
}

async function read<T>(store: string, key?: IDBValidKey): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, "readonly");
    const request =
      key === undefined
        ? transaction.objectStore(store).getAll()
        : transaction.objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function write(
  store: string,
  operation: (store: IDBObjectStore) => void,
): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, "readwrite");
    operation(transaction.objectStore(store));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function validProducts(value: unknown): value is Product[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.length <= 8 &&
    value.every(isProduct) &&
    new Set(value.map((product) => product.id)).size === value.length
  );
}

export async function loadDraft(): Promise<Product[] | undefined> {
  try {
    const backup: unknown = JSON.parse(
      localStorage.getItem(BACKUP_KEY) ?? "null",
    );
    if (validProducts(backup)) return backup;
  } catch {
    /* Existing IndexedDB drafts remain usable without localStorage. */
  }
  const draft = await read<unknown>("settings", "draft");
  return validProducts(draft) ? draft : undefined;
}
export function backupDraft(products: Product[]): void {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify(products));
  } catch {
    /* IndexedDB remains the main storage. */
  }
}
export async function saveDraft(products: Product[]): Promise<void> {
  const snapshot = JSON.stringify(products);
  backupDraft(products);
  await write("settings", (store) => {
    store.put(products, "draft");
  });
  try {
    if (localStorage.getItem(BACKUP_KEY) === snapshot)
      localStorage.removeItem(BACKUP_KEY);
  } catch {
    /* No synchronous backup to remove. */
  }
}
export async function loadHistory(): Promise<HistoryEntry[]> {
  const entries = await read<unknown[]>("history");
  return entries
    .filter((entry): entry is HistoryEntry => {
      if (!entry || typeof entry !== "object") return false;
      const item = entry as HistoryEntry;
      return (
        typeof item.id === "string" &&
        Number.isFinite(item.savedAt) &&
        Number.isFinite(new Date(item.savedAt).getTime()) &&
        validProducts(item.products)
      );
    })
    .sort((a, b) => b.savedAt - a.savedAt);
}
export async function saveHistory(entry: HistoryEntry): Promise<void> {
  await write("history", (store) => {
    store.put(entry);
  });
  const entries = await loadHistory();
  if (entries.length > 50)
    await write("history", (store) => {
      entries.slice(50).forEach((item) => {
        store.delete(item.id);
      });
    });
}
export async function removeHistory(id: string): Promise<void> {
  await write("history", (store) => {
    store.delete(id);
  });
}
export async function clearHistory(): Promise<void> {
  await write("history", (store) => {
    store.clear();
  });
}
