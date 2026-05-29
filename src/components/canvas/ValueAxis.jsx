import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { useEffect } from "react";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { mathUtils } from "../../engine/mathUtils";

const ValueAxis = () => {
    useUpdate("AntiRise");
    const JOINTS = store.model.JOINT.store;
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true"
        ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
        : BASE_SCALE / window.innerWidth;

    const o = { x: JOINTS["2"].x, y: 0 };
    const cm = {
        x: store.model.centerOfMass.xOffset + JOINTS["1"].x,
        y: store.model.centerOfMass.yOffset + JOINTS["1"].y
    };
    const gy = JOINTS["2"].y + store.model.wheels.f.rimDiameter / 2 + store.model.wheels.f.tyreHeight;

    const vAxleLine = { A: { x: o.x, y: -99999 }, B: { x: o.x, y: 99999 } };
    const hCmLine = { A: { x: cm.x, y: cm.y }, B: { x: o.x, y: cm.y } };
    const hGroundLine = { A: { x: -99999, y: gy }, B: { x: 99999, y: gy } };

    const cmAxisIntersect = mathUtils.lineIntersect(vAxleLine.A, vAxleLine.B, hCmLine.A, hCmLine.B);
    const groundAxisIntersect = mathUtils.lineIntersect(vAxleLine.A, vAxleLine.B, hGroundLine.A, hGroundLine.B);

    return (
        <g opacity={1} pointerEvents="none" style={{ mixBlendMode: "difference" }}>
            <line x1={o.x} y1={-99999} x2={o.x} y2={99999} stroke={style.css.color.orange} strokeWidth={STROKE_SIZE * scale} opacity="0.5" />
            <line x1={cm.x} y1={cm.y} x2={o.x} y2={cm.y} stroke={style.css.color.orange} strokeWidth={STROKE_SIZE * scale} opacity="0.5" />
            <line x1={-99999} y1={gy} x2={99999} y2={gy} stroke={style.css.color.orange} strokeWidth={STROKE_SIZE * scale} opacity="0.5" />

            {cmAxisIntersect && (
                <text
                    x={cmAxisIntersect.x + LINK_WIDTH * scale * 0.1}
                    y={cmAxisIntersect.y + LINK_WIDTH * scale * 0.25}
                    fill={style.css.color.orange}
                    fontSize={LINK_WIDTH / 4 * scale}
                    fontFamily="monospace"
                >
                    100%
                </text>
            )}
            {groundAxisIntersect && (
                <text
                    x={groundAxisIntersect.x + LINK_WIDTH * scale * 0.1}
                    y={groundAxisIntersect.y + LINK_WIDTH * scale * 0.3}
                    fill={style.css.color.orange}
                    fontSize={LINK_WIDTH / 3.5 * scale}
                    fontFamily="monospace"
                >
                    0%
                </text>
            )}
        </g>
    );
}

export default ValueAxis;