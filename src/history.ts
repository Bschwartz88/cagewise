import type { GameRecord } from './record';

// Finished games live in this browser only. Nothing here sends them anywhere.
const open = () => new Promise<IDBDatabase>((yes, no) => {
  const r = indexedDB.open('cagewise', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('games', { keyPath: 'id' });
  r.onsuccess = () => yes(r.result);
  r.onerror = () => no(r.error);
});

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((yes, no) => {
      const tx = db.transaction('games', mode);
      const r = work(tx.objectStore('games'));
      tx.oncomplete = () => yes(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Keeps the first finish of a puzzle; solving the same board again after an undo changes nothing. */
export async function saveGame(r: GameRecord) {
  try {
    await run('readwrite', (s) => s.add(r));
  } catch (e) {
    if ((e as DOMException | null)?.name !== 'ConstraintError') throw e;
  }
  void navigator.storage?.persist?.(); // asks the browser not to clear it when space runs low
}
export const allGames = async (): Promise<GameRecord[]> =>
  (await run<GameRecord[]>('readonly', (s) => s.getAll())).sort((a, b) => a.finished.localeCompare(b.finished));
