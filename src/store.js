// Keeps one saved copy of an app's database in this browser (IndexedDB).
const STORE = "databases";

function finished(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function open(appName) {
    const request = indexedDB.open(`nightshift-${appName}`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    return finished(request);
}

export async function openStore(appName) {
    const database = await open(appName);

    function write(change) {
        return new Promise((resolve, reject) => {
            const transaction = database.transaction(STORE, "readwrite");
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
            change(transaction.objectStore(STORE));
        });
    }

    return {
        read: () => finished(database.transaction(STORE).objectStore(STORE).get("current")),
        save: (copy) => write((store) => store.put(copy, "current")),
        clear: () => write((store) => store.delete("current")),
    };
}
