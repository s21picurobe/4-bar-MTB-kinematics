import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";

const Wheels = () => {
    useUpdate("Wheels");

    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true" ? store.canvas.scale * (BASE_SCALE / window.innerWidth) : BASE_SCALE / window.innerWidth;

    const jointWF = store.model.JOINT.store[2];
    const jointWR = store.model.JOINT.store[3];
    const wheelRF = store.model.wheels.f.rimDiameter / 2;
    const wheelRR = store.model.wheels.r.rimDiameter / 2;
    const tyreHF = store.model.wheels.f.rimDiameter / 2 + store.model.wheels.f.tyreHeight; 
    const tyreHR = store.model.wheels.r.rimDiameter / 2 + store.model.wheels.r.tyreHeight;

    return (
        <g opacity={1}>
            {jointWF.visible && <g>
            <circle
                cx={jointWF.x}
                cy={jointWF.y}
                r={wheelRF}
                fill="none"
                stroke={style.css.color.grey4}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents="none"
            />
            <circle
                cx={jointWF.x}
                cy={jointWF.y}
                r={tyreHF}
                fill="none"
                stroke={style.css.color.grey4}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents="none"
                strokeDasharray={`${2 * scale} ${2 * scale}`}
            />
            </g>}
            {jointWR.visible && <g>
            <circle
                cx={jointWR.x}
                cy={jointWR.y}
                r={wheelRR}
                fill="none"
                stroke={style.css.color.grey4}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents="none"
            />
            <circle
                cx={jointWR.x}
                cy={jointWR.y}
                r={tyreHR}
                fill="none"
                stroke={style.css.color.grey4}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents="none"
                strokeDasharray={`${2 * scale} ${2 * scale}`}
            />
            </g>}
        </g>
    )
}

export default Wheels;