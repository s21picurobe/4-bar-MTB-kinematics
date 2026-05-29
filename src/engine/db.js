// engine/db.js
export const dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open("KinematicDB", 3);

    request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains("images")) {
            db.createObjectStore("images");
        }
    };

    request.onsuccess = () => {
        resolve(request.result);
    };

    request.onerror = () => {
        reject(request.error);
    };
});
