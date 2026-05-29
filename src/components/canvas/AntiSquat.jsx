import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import { useEffect } from "react";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { mathUtils } from "../../engine/mathUtils";

const AntiSquat = () => {
    useUpdate("AntiSquat");
    try {
    const JOINTS = store.model.JOINT.store;
    const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = preferences.getLocalStorage("view_scale-link-width") === "true"
        ? store.canvas.scale * (BASE_SCALE / window.innerWidth)
        : BASE_SCALE / window.innerWidth;

    let suspensionLinkIds = storeUtils.getSuspensionLinksOfJoint("3");
    let instantCenter = null;

    //rear axle on static link
    if (suspensionLinkIds.length === 0) {
        const staticLinkId = storeUtils.getSuspensionLinkOfStaticJoint("3");
        if (!staticLinkId) { store.analysis.wIC = null; throw new Error("ERROR: Improper rear wheel attachment"); };
        suspensionLinkIds = [...staticLinkId];
    }

    //rear axle on 1 link
    if (suspensionLinkIds.length === 1) {

        if (kinematicUtils.isValidRocker(suspensionLinkIds[0])) {
            const anchoredJoints = storeUtils.getAnchoredJointsOfLink(suspensionLinkIds[0]);
            instantCenter = { x: JOINTS[anchoredJoints[0]].x, y: JOINTS[anchoredJoints[0]].y };
        } else {
            const allSuspensionLinkIds = storeUtils.getSuspensionLinks();
            const rockerLinkIds = [];
            for (let i = 0; i < allSuspensionLinkIds.length; i++) {
                if (allSuspensionLinkIds[i] !== suspensionLinkIds[0]) rockerLinkIds.push(allSuspensionLinkIds[i]);
            }
            const pivots0 = storeUtils.getRockerPivots(rockerLinkIds[0]);
            const pivots1 = storeUtils.getRockerPivots(rockerLinkIds[1]);

            instantCenter = mathUtils.lineIntersect(pivots0[0], pivots0[1], pivots1[0], pivots1[1]);
        }

    } else {
        //rear axle on 2 links
        if (suspensionLinkIds.length === 2) {

            if (kinematicUtils.isValidRocker(suspensionLinkIds[0])) {
                const anchoredJoints = storeUtils.getAnchoredJointsOfLink(suspensionLinkIds[0]);
                instantCenter = { x: JOINTS[anchoredJoints[0]].x, y: JOINTS[anchoredJoints[0]].y };
            }
            if (kinematicUtils.isValidRocker(suspensionLinkIds[1])) {
                const anchoredJoints = storeUtils.getAnchoredJointsOfLink(suspensionLinkIds[1]);
                instantCenter = { x: JOINTS[anchoredJoints[1]].x, y: JOINTS[anchoredJoints[1]].y };
            }

        }
    }

    if (!instantCenter) return;

    // axle-ic line
    const axle = { x: JOINTS["3"].x, y: JOINTS["3"].y };
    const axleICLineDx = axle.x - instantCenter.x;
    const axleICLineDy = axle.y - instantCenter.y;
    const length = 100; // pseudo infinite line

    // axle-ic point
    let axleICPoint = instantCenter;
    const chainline = kinematicUtils.getRealChainline();
    const intersection = mathUtils.lineIntersect(axle, instantCenter, chainline.A, chainline.B);
    if (intersection) axleICPoint = intersection;

    // antis-squat line
    const contactPatch = {x: axle.x , y: axle.y + store.model.wheels.r.rimDiameter / 2 + store.model.wheels.r.tyreHeight};
    const antisquatLineDx = contactPatch.x - axleICPoint.x;
    const antisquatLineDy = contactPatch.y - axleICPoint.y;

    // anti-squat point
    const antiSquatPoint = mathUtils.lineIntersect(contactPatch, axleICPoint, {x: JOINTS["2"].x ,y: 0}, {x: JOINTS["2"].x ,y: 1000});
    const rangeY = {
        y0: contactPatch.y,
        y1: store.model.centerOfMass.yOffset + JOINTS["1"].y
    };
    const antiSquatPercentage = Math.round(((antiSquatPoint.y - rangeY.y0) / (rangeY.y1 - rangeY.y0)) * 100);

    store.analysis.bIC = instantCenter;

     return (
        <g opacity={1} pointerEvents="none">
            {instantCenter && (
                <g>
                    {/* anti-squat line  explain dash array issues*/}
                    <line
                        x1={contactPatch.x - antisquatLineDx * length}
                        y1={contactPatch.y - antisquatLineDy * length}
                        x2={axleICPoint.x + antisquatLineDx * length}
                        y2={axleICPoint.y + antisquatLineDy * length}
                        stroke="white"
                        strokeWidth={STROKE_SIZE * scale}
                        opacity="0.5"
                    />
                    {/* axle chainline line */}
                    <line
                        x1={axle.x - axleICLineDx * length}
                        y1={axle.y - axleICLineDy * length}
                        x2={instantCenter.x + axleICLineDx * length}
                        y2={instantCenter.y + axleICLineDy * length}
                        stroke="cyan"
                        strokeWidth={STROKE_SIZE * scale}
                        opacity="0.5"
                    />
                    {/* instant center */}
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
                            y={instantCenter.y - LINK_WIDTH * scale * 0.2}
                            fill="white"
                            fontSize={LINK_WIDTH / 3.5 * scale}
                            fontFamily="monospace"
                        >
                            wIC
                        </text>
                    </g>
                    {/* anti-squat point */}
                    <g>
                        {/* cross vertical */}
                        <line
                            x1={antiSquatPoint.x - LINK_WIDTH / 4 * scale}
                            y1={antiSquatPoint.y}
                            x2={antiSquatPoint.x + LINK_WIDTH / 4 * scale}
                            y2={antiSquatPoint.y}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross horizontal */}
                        <line
                            x1={antiSquatPoint.x}
                            y1={antiSquatPoint.y - LINK_WIDTH / 4 * scale}
                            x2={antiSquatPoint.x}
                            y2={antiSquatPoint.y + LINK_WIDTH / 4 * scale}
                            stroke="white"
                            strokeWidth={STROKE_SIZE * scale}
                            strokeLinecap="flat"
                        />
                        {/* cross label */}
                        <text
                            x={antiSquatPoint.x + LINK_WIDTH * scale * 0.2}
                            y={antiSquatPoint.y - LINK_WIDTH * scale * 0.2}
                            fill="white"
                            fontSize={LINK_WIDTH / 3.5 * scale}
                            fontFamily="monospace"
                        >
                            AS {antiSquatPercentage}%
                        </text>
                    </g>
                </g>
            )}
        </g>
    );
    } catch (e) {
        
    }
}

export default AntiSquat;