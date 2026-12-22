"use client";

export type SharedDocumentFile = { id: string; file: File };

type StoredFile = { id: string; name: string; type: string; size: number; lastModified: number; blob: Blob };

const DB_NAME = "noxyra-shared-files";
const STORE_NAME = "documents";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Impossible d’ouvrir la bibliothèque de fichiers."));
  });
}

export async function listSharedFiles(): Promise<SharedDocumentFile[]> {
  const db = await openDatabase();
  try {
    const records = await new Promise<StoredFile[]>((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result as StoredFile[]);
      request.onerror = () => reject(request.error);
    });
    return records.sort((a, b) => b.lastModified - a.lastModified).map(record => ({
      id: record.id,
      file: new File([record.blob], record.name, { type: record.type, lastModified: record.lastModified })
    }));
  } finally { db.close(); }
}

export async function saveSharedFiles(files: File[]): Promise<SharedDocumentFile[]> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      files.forEach(file => {
        const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2);
        store.put({ id, name: file.name, type: file.type, size: file.size, lastModified: file.lastModified, blob: file } satisfies StoredFile);
      });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Impossible d’enregistrer les fichiers."));
      transaction.onabort = () => reject(transaction.error || new Error("Enregistrement des fichiers interrompu."));
    });
  } finally { db.close(); }
  return listSharedFiles();
}

export async function deleteSharedFile(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
