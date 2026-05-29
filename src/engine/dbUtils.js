import { dbPromise } from "./db";
import { store } from "./store";
import { events } from "./events";

export const dbUtils = {

    async saveImageToIndexedDB(file) {
        const db = await dbPromise;

        const tx = db.transaction("images", "readwrite");
        tx.objectStore("images").put(file, "reference_image");

       //tx.oncomplete = () => console.log("[saveImage] Image saved");
        tx.onerror = (e) => console.error("[saveImage] TX ERROR:", e);
    },

    async loadReferenceImage(callback) {
        const db = await dbPromise;

        const tx = db.transaction("images", "readonly");
        const req = tx.objectStore("images").get("reference_image");

        req.onsuccess = () => {
            const file = req.result;
            if (!file) {
                //console.warn("LOAD_IMAGE_ERROR: No image found.");
                return;
            }

            const url = URL.createObjectURL(file);
            callback(url);
        };

        req.onerror = (e) => console.error("LOAD_IMAGE_ERROR:", e);
    },

    async deleteReferenceImage(callback) {
        const db = await dbPromise;

        const tx = db.transaction("images", "readwrite");
        tx.objectStore("images").delete("reference_image");

        tx.oncomplete = () => {
            //console.log("[deleteImage] Image deleted");

            store.ui.referenceImage.url = "";
            store.ui.referenceImage.preview.scale = 1;
            store.ui.referenceImage.preview.x = 0;
            store.ui.referenceImage.preview.y = 0;

            localStorage.removeItem("reference-image_bb-x");
            localStorage.removeItem("reference-image_bb-y");
            localStorage.removeItem("reference-image_rear-axle-x");
            localStorage.removeItem("reference-image_rear-axle-y");

            if (callback) callback();
            events.emit("ReferenceImage");
            events.emit("ReferenceImageSetup");
        };

        tx.onerror = (e) => console.error("[deleteImage] TX ERROR:", e);
    }
};
