import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { useEffect } from "react";

const AxlePath = () => {
    useUpdate("AxlePath");

    const points = store.ui.suspensionSliders.axlePath;
    if (!points) return null;

    const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

    return (
        <g opacity={1} pointerEvents="none">
            <path
                d={d}
                fill="none"
                stroke={style.css.color.orange}
                strokeWidth={1}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </g>
    );
}

export default AxlePath;