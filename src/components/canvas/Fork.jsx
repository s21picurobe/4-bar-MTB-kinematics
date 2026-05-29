import { useLayoutEffect } from "react";
import { store } from "../../engine/store";
import { preferences } from "../../config/preferences";
import { useUpdate } from "../../engine/useUpdate";
import { style } from "../../config/style";
import { events } from "../../engine/events";
import { storeUtils } from "../../engine/storeUtils";

const Fork = () => {
    useUpdate("Fork");

    // render parameters
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale =
        preferences.getLocalStorage("view_scale-link-width") === "true"
            ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
            : BASE_SCALE / window.innerWidth;
    const preview = store.model.susp.fork.preview;

    // geometry parameters
    const jointStore = store.model.JOINT.store;
    const FORK = store.model.susp.fork;
    const canvas = store.mouse.canvas;
    const axle = jointStore["2"];

    // helpers
    function projectMouse(ax, ay, mx, my, length) {
        const vx = mx - ax;
        const vy = my - ay;
        const d = Math.hypot(vx, vy) || 1;
        const nx = vx / d;
        const ny = vy / d;

        return {
            x: ax + nx * length,
            y: ay + ny * length
        };
    }

    function getStrokePoint() {
        const base = FORK.base;
        const crown = FORK.crown;
        const travel = FORK.travel;
        const ATCVector = { x: base.x - crown.x, y: base.y - crown.y };
        const ATCD = Math.hypot(base.x - crown.x, base.y - crown.y);
        const ATCUnitVector = { x: ATCVector.x / ATCD, y: ATCVector.y / ATCD };
        FORK.unitVector = ATCUnitVector;
        return { x: ATCUnitVector.x * travel, y: ATCUnitVector.y * travel };
    }

    // hooks
    useLayoutEffect(() => {
        if (!FORK.preview) return;
        if (FORK.ATC === null) return;
        if (FORK.travel === null) return;
        if (FORK.offset === null) return;

        const crown = projectMouse(axle.x, axle.y, canvas.x, canvas.y, Math.hypot(FORK.ATC, FORK.offset));

        const distance = Math.hypot(axle.x - crown.x, axle.y - crown.y) || 1;
        const unitVector = { x: (axle.x - crown.x) / distance, y: (axle.y - crown.y) / distance };

        let forkAngle = Math.atan2(unitVector.y, unitVector.x);

        const phi = Math.atan2(FORK.offset, FORK.ATC);
        const axisAngle = forkAngle + phi;

        const SNAP = 0.1 * Math.PI / 180;
        const snappedAxisAngle = Math.round(axisAngle / SNAP) * SNAP;

        const axisDirX = Math.cos(snappedAxisAngle);
        const axisDirY = Math.sin(snappedAxisAngle);

        FORK.base = {
            x: crown.x + axisDirX * FORK.ATC,
            y: crown.y + axisDirY * FORK.ATC,
            referenceX: crown.x + axisDirX * FORK.ATC,
            referenceY: crown.y + axisDirY * FORK.ATC
        };
        FORK.crown = {
            x: crown.x,
            y: crown.y,
            referenceX: crown.x,
            referenceY: crown.y
        };
        FORK.axle = {
            x: axle.x,
            y: axle.y,
            referenceX: axle.x,
            referenceY: axle.y
        };
        FORK.angle = snappedAxisAngle * 180 / Math.PI;
        FORK.visible = true;


    }, [FORK.preview, canvas.x, canvas.y, axle.x, axle.y, FORK.ATC, FORK.offset]);

    if (!FORK.visible) return;
    const strokePoint = getStrokePoint();

    return (
        <g>
            {/* crown */}
            <circle
                r={(LINK_WIDTH / 20) * scale}
                cx={FORK.crown.x}
                cy={FORK.crown.y}
                fill={style.css.color.orange}
            />

            {/* bottom of ATC */}
            <circle
                r={LINK_WIDTH / 20 * scale}
                cx={FORK.base.x}
                cy={FORK.base.y}
                fill={preview ? style.css.color.orange : "yellow"}
            />

            {/* stroke */}
            {!preview && <line
                x1={FORK.base.x - strokePoint.x}
                y1={FORK.base.y - strokePoint.y}
                x2={FORK.crown.x}
                y2={FORK.crown.y}
                stroke="yellow"
                strokeWidth={LINK_WIDTH / 3 * scale}
                strokeLinecap="none"
            />}
            {!preview && <circle
                r={LINK_WIDTH / 20 * scale}
                cx={FORK.base.x - strokePoint.x}
                cy={FORK.base.y - strokePoint.y}
                fill={style.css.color.grey2}
            />}

            {/* steering axis line */}
            <line
                x1={preview ? FORK.crown.x : FORK.base.x - strokePoint.x}
                y1={preview ? FORK.crown.y : FORK.base.y - strokePoint.y}
                x2={FORK.base.x}
                y2={FORK.base.y}
                stroke={preview ? style.css.color.orange : "yellow"}
                strokeDasharray={preview ? `${4 * scale} ${4 * scale}` : "none"}
                strokeWidth={STROKE_SIZE * scale}
                strokeLinecap="round"
            />
        </g>
    );
};

export default Fork;