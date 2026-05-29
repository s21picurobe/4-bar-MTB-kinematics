import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { useEffect } from "react";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { mathUtils } from "../../engine/mathUtils";

const Trail = () => {
    useUpdate("Trail");
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true"
        ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
        : BASE_SCALE / window.innerWidth;

    const JOINTS = store.model.JOINT.store;
    const FORK = store.model.susp.fork;
    const forkVector = FORK.unitVector;
    const groundY = JOINTS["2"].y + store.model.wheels.f.rimDiameter / 2 + store.model.wheels.f.tyreHeight;
    const t = (groundY - FORK.base.y) / forkVector.y;
    const steeringAxisGroundIntersection = {
        x: FORK.base.x + t * forkVector.x,
        y: groundY
    };

    const trail = Math.abs(JOINTS["2"].x - steeringAxisGroundIntersection.x);
    const trailMidX = (JOINTS["2"].x + steeringAxisGroundIntersection.x) / 2;

    return (
        <g opacity={1} pointerEvents="none">
            <line
                x1={FORK.base.x}
                y1={FORK.base.y}
                x2={steeringAxisGroundIntersection.x}
                y2={steeringAxisGroundIntersection.y}
                stroke={"yellow"}
                strokeWidth={STROKE_SIZE * scale}
                opacity="0.5"
                strokeDasharray={`${LINK_WIDTH / 4 * scale} ${LINK_WIDTH / 4 * scale}`} />
            <line
                x1={JOINTS["2"].x}
                y1={groundY}
                x2={steeringAxisGroundIntersection.x}
                y2={steeringAxisGroundIntersection.y}
                stroke={"yellow"}
                strokeWidth={STROKE_SIZE * scale} />
            <text
                x={JOINTS["2"].x + LINK_WIDTH / 3.5}
                y={groundY - LINK_WIDTH / 8 * scale}
                textAnchor="start"
                fontSize={LINK_WIDTH / 3.5 * scale}
                fill={"yellow"}
                stroke={style.css.color.grey2}
                strokeWidth={STROKE_SIZE * 2 * scale}
                style={{ paintOrder: "stroke fill" }}
            >
            {Math.round(trail)} mm
        </text>
        </g >
    );
}

export default Trail;