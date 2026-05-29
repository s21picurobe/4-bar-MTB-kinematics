import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { useEffect } from "react";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { mathUtils } from "../../engine/mathUtils";

const AntiRise = () => {
    useUpdate("AntiRise");
    const JOINTS = store.model.JOINT.store;
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true"
        ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
        : BASE_SCALE / window.innerWidth;

    const brakeLinkId = store.model.brakes.r.linkId;
    let instantCenter = null;

    if (!brakeLinkId) { store.analysis.bIC = null; return };

    // instant center
    if (kinematicUtils.isValidRocker(brakeLinkId)) {
        const anchoredJoints = storeUtils.getAnchoredJointsOfLink(brakeLinkId);
        instantCenter = { x: JOINTS[anchoredJoints[0]].x, y: JOINTS[anchoredJoints[0]].y };
    } else {
        const allSuspensionLinkIds = storeUtils.getSuspensionLinks();
        const rockerLinkIds = [];
        for (let i = 0; i < allSuspensionLinkIds.length; i++) {
            if (allSuspensionLinkIds[i] !== brakeLinkId) rockerLinkIds.push(allSuspensionLinkIds[i]);
        }
        const pivots0 = storeUtils.getRockerPivots(rockerLinkIds[0]);
        const pivots1 = storeUtils.getRockerPivots(rockerLinkIds[1]);

        instantCenter = mathUtils.lineIntersect(pivots0[0], pivots0[1], pivots1[0], pivots1[1]);
    }

    if (!instantCenter) return;

    // antis-rise line
    const axle = { x: JOINTS["3"].x, y: JOINTS["3"].y };
    const contactPatch = { x: axle.x, y: axle.y + store.model.wheels.r.rimDiameter / 2 + store.model.wheels.r.tyreHeight };
    const antiRiseLineDx = contactPatch.x - instantCenter.x;
    const antiRiseLineDy = contactPatch.y - instantCenter.y;

    // anti-rise point
    const antiRisePoint = mathUtils.lineIntersect(contactPatch, instantCenter, { x: JOINTS["2"].x, y: 0 }, { x: JOINTS["2"].x, y: 1000 });

    // anti-rise value
    const rangeY = {
        y0: contactPatch.y,
        y1: store.model.centerOfMass.yOffset + JOINTS["1"].y
    };
    const antiRisePercentage = Math.round(((antiRisePoint.y - rangeY.y0) / (rangeY.y1 - rangeY.y0)) * 100);


    store.analysis.bIC = instantCenter;

    return (
        <g opacity={1} pointerEvents="none">
            {instantCenter && (
                <g>
                    <line
                        x1={contactPatch.x - antiRiseLineDx * 100}
                        y1={contactPatch.y - antiRiseLineDy * 100}
                        x2={instantCenter.x + antiRiseLineDx * 100}
                        y2={instantCenter.y + antiRiseLineDy * 100}
                        stroke="white"
                        strokeWidth={STROKE_SIZE * scale}
                        opacity="0.5"
                    />
                    <g>
                        {/* cross vertical */}
                        <line
                            x1={instantCenter.x - LINK_WIDTH / 4 * scale}
                            y1={instantCenter.y}
                            x2={instantCenter.x + LINK_WIDTH / 4 * scale}
                            y2={instantCenter.y}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross horizontal */}
                        <line
                            x1={instantCenter.x}
                            y1={instantCenter.y - LINK_WIDTH / 4 * scale}
                            x2={instantCenter.x}
                            y2={instantCenter.y + LINK_WIDTH / 4 * scale}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross label */}
                        <text
                            x={instantCenter.x + LINK_WIDTH * scale * 0.2}
                            y={instantCenter.y + LINK_WIDTH * scale * 0.35}
                            fill="white"
                            fontSize={LINK_WIDTH / 3.5 * scale}
                            fontFamily="monospace"
                        >
                            bIC
                        </text>
                    </g>
                    {/* anti-squat point */}
                    <g>
                        {/* cross vertical */}
                        <line
                            x1={antiRisePoint.x - LINK_WIDTH / 4 * scale}
                            y1={antiRisePoint.y}
                            x2={antiRisePoint.x + LINK_WIDTH / 4 * scale}
                            y2={antiRisePoint.y}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross horizontal */}
                        <line
                            x1={antiRisePoint.x}
                            y1={antiRisePoint.y - LINK_WIDTH / 4 * scale}
                            x2={antiRisePoint.x}
                            y2={antiRisePoint.y + LINK_WIDTH / 4 * scale}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross label */}
                        <text
                            x={antiRisePoint.x + LINK_WIDTH * scale * 0.2}
                            y={antiRisePoint.y + LINK_WIDTH * scale * 0.32}
                            fill="white"
                            fontSize={LINK_WIDTH / 3.5 * scale}
                            fontFamily="monospace"
                        >
                            AR {antiRisePercentage}%
                        </text>
                    </g>
                </g>
            )}
        </g>
    );
}

export default AntiRise;