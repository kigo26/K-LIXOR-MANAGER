import { openDB } from "idb";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { toast } from "sonner";

const DB_NAME = "agai-offline-sync";
const STORE_NAME = "sync-queue";

export async function initDB() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    },
  });
}

// Ensure type window is available and extended for SyncManager
declare global {
  interface ServiceWorkerRegistration {
    readonly sync: {
      register(tag: string): Promise<void>;
      getTags(): Promise<string[]>;
    };
  }
}

export async function enqueueAction(action: {
  type: string;
  payload: any;
  timestamp: number;
}) {
  const database = await initDB();
  await database.add(STORE_NAME, action);

  if ("serviceWorker" in navigator && "SyncManager" in window) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.sync.register("sync-offline");
      toast.info(
        "Action saved offline. It will sync automatically when connection is restored.",
        { id: "offline-sync" },
      );
    } catch (e) {
      console.error("Background sync error", e);
    }
  } else {
    // Fallback if background sync is not supported
    toast.info("Action saved offline. It will sync when you are back online.", {
      id: "offline-sync",
    });
  }
}

let isSyncing = false;

export async function processOfflineQueue() {
  if (isSyncing || !navigator.onLine) return;
  isSyncing = true;

  try {
    const database = await initDB();
    const tx = database.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const allActions = await store.getAll();

    if (allActions.length === 0) {
      isSyncing = false;
      return;
    }

    let syncedCount = 0;

    for (const action of allActions) {
      try {
        if (action.type === "ADD_HANDOVER_NOTE") {
          const ref = doc(db, "shifts", action.payload.shiftId);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const existing = snap.data().handoverNotes || [];
            await updateDoc(ref, {
              handoverNotes: [...existing, action.payload.note],
            });
          }
        } else if (action.type === "UPDATE_STOCK") {
          const ref = doc(db, "products", action.payload.productId);
          await updateDoc(ref, { currentStock: action.payload.newQuantity });
        }
        await store.delete(action.id);
        syncedCount++;
      } catch (actionError) {
        console.error("Failed to sync queued action", action, actionError);
      }
    }

    if (syncedCount > 0) {
      toast.success(
        `Successfully synced ${syncedCount} queued action(s) to server.`,
      );
    }
  } catch (error) {
    console.error("Sync process failed", error);
  } finally {
    isSyncing = false;
  }
}
