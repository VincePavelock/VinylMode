/**
 * Local-only blob storage (IndexedDB) for the artist's own files: master, renders,
 * artwork. Files never leave this browser on this Mac unless an engineer submits
 * the master to the configured engine. Falls back to memory if IndexedDB is unavailable.
 */
const DB = 'vinylmode-showcase-files';
const STORE = 'files';
const memory = new Map<string, Blob>();

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  memory.set(key, blob);
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
}

export async function getBlob(key: string): Promise<Blob | undefined> {
  const hit = memory.get(key);
  if (hit) return hit;
  const db = await open();
  if (!db) return undefined;
  const blob = await new Promise<Blob | undefined>((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => resolve(undefined);
  });
  db.close();
  if (blob) memory.set(key, blob);
  return blob;
}

export async function clearBlobs(): Promise<void> {
  memory.clear();
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
}

const urls = new Map<string, string>();
/** A stable object URL for a stored blob (for <img> and <audio>). */
export async function blobUrl(key: string): Promise<string | undefined> {
  const cached = urls.get(key);
  if (cached) return cached;
  const blob = await getBlob(key);
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  urls.set(key, url);
  return url;
}

export function forgetUrl(key: string) {
  const u = urls.get(key);
  if (u) URL.revokeObjectURL(u);
  urls.delete(key);
}
