import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { mathUtils } from "../../engine/mathUtils";

const Drivetrain = () => {
    useUpdate("Drivetrain");

    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true" ? store.canvas.scale * (BASE_SCALE / window.innerWidth) : BASE_SCALE / window.innerWidth;

    store.model.dtrain.ring.size = Number(preferences.getLocalStorage("config_drivetrain-ring-size"));
    store.model.dtrain.sprocket.size = Number(preferences.getLocalStorage("config_drivetrain-sprocket-size"));
    store.model.dtrain.idler.upper.size = Number(preferences.getLocalStorage("config_drivetrain-upper-idler-size"));
    store.model.dtrain.beltdrive = preferences.getLocalStorage("config_drivetrain-beltdrive");

    const ring = store.model.dtrain.ring;
    const idler = store.model.dtrain.idler.upper;
    const sprocket = store.model.dtrain.sprocket;
    const beltdrive = store.model.dtrain.beltdrive === "true";

    const ringD = ring.size * (!beltdrive ? 12.7 : 11) / Math.PI;
    const idlerD = idler.size * (!beltdrive ? 12.7 : 11) / Math.PI;
    const sprocketD = sprocket.size * (!beltdrive ? 12.7 : 11) / Math.PI;

    const JOINTS = store.model.JOINT.store;

    let sprocketIdlerChainline = null;
    let sprocketRingChainline = null;
    let idlerRingChainline = null;

    try {
        sprocketIdlerChainline = mathUtils.horizontalChainline(JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2, JOINTS[idler.jointId].x, JOINTS[idler.jointId].y, idlerD / 2);
    } catch (e) { };
    try {
        sprocketRingChainline = mathUtils.horizontalChainline(JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2, JOINTS[ring.jointId].x, JOINTS[ring.jointId].y, ringD / 2);
    } catch (e) { };
    try {
        idlerRingChainline = mathUtils.verticalChainline(JOINTS[idler.jointId].x, JOINTS[idler.jointId].y, idlerD / 2, JOINTS[ring.jointId].x, JOINTS[ring.jointId].y, ringD / 2);
    } catch (e) { };

    if (sprocketIdlerChainline) store.model.dtrain.chainline = sprocketIdlerChainline;
    if (sprocketRingChainline) store.model.dtrain.chainline = sprocketRingChainline;

    return (
        <g opacity={1} pointerEvents="none">
            {/* background */}
            <g opacity={1}>
                {ring.jointId && ring.size &&
                    <circle
                        cx={JOINTS[ring.jointId].x}
                        cy={JOINTS[ring.jointId].y}
                        r={ringD / 2}
                        fill="none"
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />
                }
                {sprocket.jointId && JOINTS[sprocket.jointId].visible &&
                    <circle
                        cx={JOINTS[sprocket.jointId].x}
                        cy={JOINTS[sprocket.jointId].y}
                        r={sprocketD / 2}
                        fill="none"
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />
                }
                {idler.jointId && JOINTS[idler.jointId].visible &&
                    <circle
                        cx={JOINTS[idler.jointId].x}
                        cy={JOINTS[idler.jointId].y}
                        r={idlerD / 2}
                        fill="none"
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />
                }
                {sprocket.jointId && sprocket.size && JOINTS[sprocket.jointId].visible && idler.jointId && idler.size && sprocketIdlerChainline &&
                    <line
                        x1={sprocketIdlerChainline.A.x}
                        y1={sprocketIdlerChainline.A.y}
                        x2={sprocketIdlerChainline.B.x}
                        y2={sprocketIdlerChainline.B.y}
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />
                }
                {sprocket.jointId && sprocket.size && JOINTS[sprocket.jointId].visible && ring.jointId && ring.size && !idler.jointId && sprocketRingChainline &&
                    <line
                        x1={sprocketRingChainline.A.x}
                        y1={sprocketRingChainline.A.y}
                        x2={sprocketRingChainline.B.x}
                        y2={sprocketRingChainline.B.y}
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />
                }
                {idler.jointId && idler.size && ring.jointId && ring.size && idlerRingChainline &&
                    <line
                        x1={idlerRingChainline.A.x}
                        y1={idlerRingChainline.A.y}
                        x2={idlerRingChainline.B.x}
                        y2={idlerRingChainline.B.y}
                        stroke={style.css.color.grey2}
                        strokeWidth={STROKE_SIZE * 3 * scale}
                    />

                }
            </g>
            {/* color */}
            {ring.jointId && ring.size &&
                <circle
                    cx={JOINTS[ring.jointId].x}
                    cy={JOINTS[ring.jointId].y}
                    r={ringD / 2}
                    fill="none"
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                />
            }
            {sprocket.jointId && JOINTS[sprocket.jointId].visible &&
                <circle
                    cx={JOINTS[sprocket.jointId].x}
                    cy={JOINTS[sprocket.jointId].y}
                    r={sprocketD / 2}
                    fill="none"
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                />
            }
            {idler.jointId && JOINTS[idler.jointId].visible &&
                <circle
                    cx={JOINTS[idler.jointId].x}
                    cy={JOINTS[idler.jointId].y}
                    r={idlerD / 2}
                    fill="none"
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                />
            }
            {sprocket.jointId && sprocket.size && JOINTS[sprocket.jointId].visible && idler.jointId && idler.size && sprocketIdlerChainline &&
                <line
                    x1={sprocketIdlerChainline.A.x}
                    y1={sprocketIdlerChainline.A.y}
                    x2={sprocketIdlerChainline.B.x}
                    y2={sprocketIdlerChainline.B.y}
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                    strokeLinecap="round"
                />
            }
            {sprocket.jointId && sprocket.size && JOINTS[sprocket.jointId].visible &&  ring.jointId && ring.size && !idler.jointId && sprocketRingChainline &&
                <line
                    x1={sprocketRingChainline.A.x}
                    y1={sprocketRingChainline.A.y}
                    x2={sprocketRingChainline.B.x}
                    y2={sprocketRingChainline.B.y}
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                    strokeLinecap="round"
                />
            }
            {idler.jointId && idler.size && ring.jointId && ring.size && idlerRingChainline &&
                <line
                    x1={idlerRingChainline.A.x}
                    y1={idlerRingChainline.A.y}
                    x2={idlerRingChainline.B.x}
                    y2={idlerRingChainline.B.y}
                    stroke="cyan"
                    strokeWidth={STROKE_SIZE * scale}
                    strokeLinecap="round"
                />

            }
        </g>
    )
}

export default Drivetrain;