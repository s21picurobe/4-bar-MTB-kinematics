import { style } from "../../config/style";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { preferences } from "../../config/preferences";
import { useEffect, useRef } from "react";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { storeUtils } from "../../engine/storeUtils";
import { events } from "../../engine/events";

const Shock = () => {
    useUpdate("Shock");

    const shockBodyRef = useRef(null)
    const SHOCK = store.model.susp.shock;

    // render parameters
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale =
        preferences.getLocalStorage("view_scale-link-width") === "true"
            ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
            : BASE_SCALE / window.innerWidth;
    const canvas = store.mouse.canvas;
    const analysisMode = store.flags.geometryLayer.analysisMode;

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

    // shock parameters
    const preview = SHOCK.preview;
    const jointStore = store.model.JOINT.store;

    if (!analysisMode) {
        const newETE = Number(preferences.getLocalStorage("config_shock-ETE"));
        const newStroke = Number(preferences.getLocalStorage("config_shock-stroke"));
        if (SHOCK.ETE !== newETE) { SHOCK.ETE = newETE;};
        if (SHOCK.stroke !== newStroke) { SHOCK.stroke = newStroke;};
    }

    // joint coord calc
    const start = {
        x: SHOCK.start.jointId ? jointStore[SHOCK.start.jointId].x : SHOCK.start.x,
        y: SHOCK.start.jointId ? jointStore[SHOCK.start.jointId].y : SHOCK.start.y
    }

    if (preview) {
        const projection = projectMouse(start.x, start.y, canvas.x, canvas.y, SHOCK.ETE);
        SHOCK.end.x = projection.x;
        SHOCK.end.y = projection.y;
    }

    const end = {
        x: SHOCK.end.jointId ? jointStore[SHOCK.end.jointId].x : SHOCK.end.x,
        y: SHOCK.end.jointId ? jointStore[SHOCK.end.jointId].y : SHOCK.end.y
    }

    const uVector = SHOCK.vector = { x: (start.x - end.x) / SHOCK.ETE, y: (start.y - end.y) / SHOCK.ETE };
    const strokePoint = { x: start.x - uVector.x * (SHOCK.stroke + 35), y: start.y - uVector.y * (SHOCK.stroke + 35) }; // 35mm for eyelet size
    SHOCK.vector = uVector;

    const handleMouseDown = (e) => {
        const startJoint = jointStore[SHOCK.start.jointId];
        if (store.ui.linkPreview.line.active ||
            store.ui.linkPreview.polygon.active ||
            store.model.susp.fork.preview ||
            e.button !== 0
        ) return;
        e.jointIds = [SHOCK.start.jointId, SHOCK.end.jointId];
        e.mouseDelta = {x: canvas.x - startJoint.x, y: canvas.y - startJoint.y};
    }

    useEffect(() => {
        const shockBody = shockBodyRef.current;
        if (!shockBody) return;

        shockBody.addEventListener("mousedown", handleMouseDown);
        return () => {
            shockBody.removeEventListener("mousedown", handleMouseDown);
        }
    }, [SHOCK.vector])

    if (!SHOCK.visible) return;
    if (!preferences.getLocalStorage("config_shock-ETE")) { SHOCK.reset(); return };
    if (!preferences.getLocalStorage("config_shock-stroke")) { SHOCK.reset();  return };

    return (
        <g>
            <circle
                r={LINK_WIDTH / 20 * scale}
                cx={start.x}
                cy={start.y}
                fill={preview ? style.css.color.orange : "yellow"}
            />
            <circle
                r={LINK_WIDTH / 20 * scale}
                cx={end.x}
                cy={end.y}
                fill={preview ? style.css.color.orange : "yellow"}
            />
            {!preview && <line
                ref={shockBodyRef}
                pointerEvents= {store.flags.geometryLayer.analysisMode ? "none" : "visible"}
                cursor="pointer"
                x1={strokePoint.x}
                y1={strokePoint.y}
                x2={end.x}
                y2={end.y}
                stroke="yellow"
                strokeWidth={LINK_WIDTH / 3 * scale}
                strokeLinecap="none"
            />}
            {!preview && <circle
                r={LINK_WIDTH / 20 * scale}
                cx={strokePoint.x}
                cy={strokePoint.y}
                fill={style.css.color.grey2}
            />}
            <line
                x1={start.x}
                y1={start.y}
                x2={preview ? end.x : strokePoint.x}
                y2={preview ? end.y : strokePoint.y}
                stroke={preview ? style.css.color.orange : "yellow"}
                strokeWidth={STROKE_SIZE * scale}
                strokeDasharray={preview ? `${4 * scale} ${4 * scale}` : "none"}
                strokeLinecap="round"
            />
        </g>
    )
}

export default Shock;