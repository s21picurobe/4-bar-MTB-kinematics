import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { preferences } from "../../config/preferences";
import { storeUtils } from "../../engine/storeUtils";
import { style } from "../../config/style";

function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg - 90) * Math.PI / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad)
    };
}

function sectorPath(cx, cy, r, startAngle, endAngle) {
    const p1 = polarToCartesian(cx, cy, r, startAngle);
    const p2 = polarToCartesian(cx, cy, r, endAngle);

    return `
        M ${cx} ${cy}
        L ${p1.x} ${p1.y}
        A ${r} ${r} 0 0 1 ${p2.x} ${p2.y}
        Z
    `;
}

const CenterOfMass = () => {
    useUpdate("CenterOfMass");

    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = storeUtils.getScale();
    const x = store.model.JOINT.store["1"].x + store.model.centerOfMass.xOffset;
    const y = store.model.JOINT.store["1"].y + store.model.centerOfMass.yOffset;
    const r = (LINK_WIDTH / 5.5) * scale;

    const d1 = sectorPath(x, y, r, 0, 90); // 90° sector so butiful
    const d2 = sectorPath(x, y, r, 180, 270); // 90° sector

    return (
        <g>
            <circle
                cx={x}
                cy={y}
                r={r}
                fill="yellow"
            />
            <path
                d={d1}
                fill="red"
                opacity="1"
            />
            <path
                d={d2}
                fill="red"
                opacity="1"
            />
             <circle
                cx={x}
                cy={y}
                r={r}
                strokeWidth={STROKE_SIZE * scale}
                stroke="yellow"
                fill="none"
            />
        </g>
    );
};

export default CenterOfMass;
