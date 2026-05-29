export const events = {
    listeners: new Map(),

    subscribe(key, fn) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, new Set());
        }
        this.listeners.get(key).add(fn);

        return () => {
            this.listeners.get(key).delete(fn);
        };
    },

    emit(key) {
        const set = this.listeners.get(key);
        if (!set) return;
        for (const fn of set) fn();
    }
};