import { useEffect, useState } from "react";
import { events } from "./events";

export function useUpdate(key) {
    const [, force] = useState(0);
    
    useEffect(() => {
        const keyList = Array.isArray(key) ? key : [key];

        const unsubscribers = keyList.map(k =>
            events.subscribe(k, () => {
                force(n => n + 1);
            })
        );

        return () => unsubscribers.forEach(u => u());
    }, [key]);
}