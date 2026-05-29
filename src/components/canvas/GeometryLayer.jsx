import React from "react";
import Grid from "./Grid";
import { useUpdate } from "../../engine/useUpdate";
import Wheels from "./Wheels";
import { useEffect, useRef } from "react";
import { store } from "../../engine/store";
import JointGroup from "./JointGroup";
import { preferences } from "../../config/preferences";
import LinkPreview from "./LinkPreview";
import LinkGroup from "./LinkGroup";
import Fork from "./Fork";
import Shock from "./Shock";
import { events } from "../../engine/events";
import ReferenceImage from "./ReferenceImage";
import CenterOfMass from "./CenterOfMass";
import Drivetrain from "./Drivetrain";
import { storeUtils } from "../../engine/storeUtils";
import { kinematicUtils } from "../../engine/kinematicUtils";
import AxlePath from "./AxlePath";
import AntiSquat from "./AntiSquat";
import AntiRise from "./AntiRise";
import ValueAxis from "./ValueAxis";
import Trail from "./Trail";

const GeometryLayer = ({ svgRef, onError }) => {
    useUpdate("GeometryLayer");

    const FORK = store.model.susp.fork;
    const jointStore = store.model.JOINT.store;
    const lastRunFlipFlop = useRef(null);
    const analysisMode = store.flags.geometryLayer.analysisMode;
    const ignore = store.flags.geometryLayer.ignore;

    function rotateToTargetY(A, B, targetY) {
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const r = Math.hypot(dx, dy);
        if (r === 0) return null;
        const dyPrime = targetY - A.y;
        if (Math.abs(dyPrime) > r) return null;
        const dxPrime = Math.sqrt(r * r - dyPrime * dyPrime);
        const angle0 = Math.atan2(dy, dx);
        const angle1a = Math.atan2(dyPrime, dxPrime);
        const angle1b = Math.atan2(dyPrime, -dxPrime);
        const norm = r => ((r + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        let radA = norm(angle1a - angle0);
        let radB = norm(angle1b - angle0);
        const rad = Math.abs(radA) <= Math.abs(radB) ? radA : radB;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const result = {
            x: A.x + dx * cosA - dy * sinA,
            y: A.y + dx * sinA + dy * cosA,
        };
        return { result, rad, deg: rad * 180 / Math.PI };
    }

    function rotatePointAround(center, point, angleRad) {
        const dx = point.x - center.x;
        const dy = point.y - center.y;
        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);
        return {
            x: center.x + dx * cosA - dy * sinA,
            y: center.y + dx * sinA + dy * cosA
        };
    }

    function rotateAllJoints(center, angle) {
        for (const key in jointStore) {
            const rotated = rotatePointAround(center, { x: jointStore[key].x, y: jointStore[key].y }, angle);
            jointStore[key].x = rotated.x;
            jointStore[key].y = rotated.y;
        }
    }

    useEffect(() => {
        if (lastRunFlipFlop.current === store.flags.geometryLayer.rerunFlipFlop) return;
        lastRunFlipFlop.current = store.flags.geometryLayer.rerunFlipFlop;

        if (!analysisMode) {
            if (ignore) { store.flags.geometryLayer.ignore = false; return };
            const SHOCK = store.model.susp.shock;
            const preview = SHOCK.preview;
            const jointStore = store.model.JOINT.store;

            if (!preview && SHOCK.visible && SHOCK.ETE && SHOCK.stroke) {
                try {
                    kinematicUtils.solve();
                } catch (e) {
                    if (!e.message.includes("KINEMATIC_ERROR")) store.output.addMessage("KINEMATIC_ERROR: Unspecified kinematic error.");
                    else store.output.addMessage(e.message);
                    store.output.addMessage("Configuration change aborted.");
                    events.emit("Debug");
                    storeUtils.loadModel("tempModelString");
                }
            }


            const rimDF = store.model.wheels.f.rimDiameter = Number(preferences.getLocalStorage("config_rim-D-F"));
            const rimDR = store.model.wheels.r.rimDiameter = Number(preferences.getLocalStorage("config_rim-D-R"));
            const tyreHF = store.model.wheels.f.tyreHeight = Number(preferences.getLocalStorage("config_tyre-H-F"));
            const tyreHR = store.model.wheels.r.tyreHeight = Number(preferences.getLocalStorage("config_tyre-H-R"));

            if (!preferences.getLocalStorage("config_shock-ETE") || !preferences.getLocalStorage("config_shock-stroke")) {
                store.model.susp.shock.reset(); storeUtils.removeOrphanJoints();
                store.model.susp.shock.reset(); storeUtils.removeOrphanJoints();
            }

            FORK.ATC = preferences.getLocalStorage("config_fork-ATC") ? Number(preferences.getLocalStorage("config_fork-ATC")) : null;
            FORK.travel = preferences.getLocalStorage("config_fork-travel") ? Number(preferences.getLocalStorage("config_fork-travel")) : null;
            FORK.offset = preferences.getLocalStorage("config_fork-offset") ? Number(preferences.getLocalStorage("config_fork-offset")) : null;

            if (!FORK.ATC || !FORK.travel || !FORK.offset) {
                FORK.visible = false;
                store.model.LINK.store["1"].visible = false;
                store.model.JOINT.store["4"].visible = false;
                store.model.JOINT.store["5"].visible = false;
            }

            if (FORK.visible && !FORK.preview && jointStore["3"].visible) {
                const forkCrown = { x: FORK.crown.x, y: FORK.crown.y };
                const forkUnitVector = { x: FORK.unitVector.x, y: FORK.unitVector.y };
                const rearAxle = { x: jointStore["3"].x, y: jointStore["3"].y };

                const newBase = { x: forkCrown.x + forkUnitVector.x * FORK.ATC, y: forkCrown.y + forkUnitVector.y * FORK.ATC };
                const newAxle = { x: newBase.x + forkUnitVector.y * FORK.offset, y: newBase.y + -forkUnitVector.x * FORK.offset };
                const targetYF = -(rimDF / 2 + tyreHF);
                const A = { x: rearAxle.x, y: rearAxle.y };

                const rotationF = rotateToTargetY(A, newAxle, targetYF).rad;
                const rotatedAxleF = rotatePointAround(A, newAxle, rotationF);
                const rotatedBase = rotatePointAround(A, newBase, rotationF);
                const rotatedCrown = rotatePointAround(A, forkCrown, rotationF);
                rotateAllJoints(A, rotationF);

                const targetYR = -(rimDR / 2 + tyreHR);
                const rotationR = rotateToTargetY(rotatedAxleF, A, targetYR).rad;
                const rotatedAxleR = rotatePointAround(rotatedAxleF, A, rotationR);
                const rotatedBase2 = rotatePointAround(rotatedAxleF, rotatedBase, rotationR);
                const rotatedCrown2 = rotatePointAround(rotatedAxleF, rotatedCrown, rotationR);
                rotateAllJoints(rotatedAxleF, rotationR);

                FORK.base = { x: rotatedBase2.x, y: rotatedBase2.y, referenceX: rotatedBase2.x, referenceY: rotatedBase2.y };
                FORK.crown = { x: rotatedCrown2.x, y: rotatedCrown2.y, referenceX: rotatedCrown2.x, referenceY: rotatedCrown2.y };
                FORK.axle = { x: rotatedAxleF.x, y: rotatedAxleF.y, referenceX: rotatedAxleF.x, referenceY: rotatedAxleF.y };
                FORK.unitVector = { x: (FORK.base.x - FORK.crown.x) / FORK.ATC, y: (FORK.base.y - FORK.crown.y) / FORK.ATC };
                FORK.angle = -(Math.atan2(FORK.unitVector.x, FORK.unitVector.y) * 180 / Math.PI - 90);
                store.model.JOINT.store["2"].x = rotatedAxleF.x;
                store.model.JOINT.store["3"].x = rotatedAxleR.x;
            }

            store.model.JOINT.store["3"].y = -(rimDR / 2 + tyreHR);
            store.model.JOINT.store["2"].y = -(rimDF / 2 + tyreHF);

            if (store.ui.linkPreview.line.active) store.ui.linkPreview.line.reset();
            if (store.ui.linkPreview.polygon.active) store.ui.linkPreview.polygon.reset();
            if (store.model.susp.fork.preview) store.model.susp.fork.reset();
            if (store.model.susp.shock.preview) store.model.susp.shock.reset();
            if (store.model.JOINT.selectedJointId) store.model.JOINT.selectedJointId = null;

            store.model.JOINT.store["2"].referencePosition = { x: store.model.JOINT.store["2"].x, y: store.model.JOINT.store["2"].y };
            store.model.JOINT.store["3"].referencePosition = { x: store.model.JOINT.store["3"].x, y: store.model.JOINT.store["3"].y };
            store.model.JOINT.store["4"].referencePosition = { x: store.model.JOINT.store["4"].x, y: store.model.JOINT.store["4"].y };
            store.model.JOINT.store["5"].referencePosition = { x: store.model.JOINT.store["5"].x, y: store.model.JOINT.store["5"].y };
            events.emit("JointGroup");
            events.emit("LinkGroup");
        }
    }, [store.flags.geometryLayer.rerunFlipFlop]);

    return (
        <>
            <style>{`
                #geometry-layer {
                    all: unset;
                    width: 100%;
                    height: 100%;
                    top: 0;
                    left: 0;
                    position: absolute;
                    overflow: hidden;
                    pointer-events: none;
                }
            `}</style>
            <svg id="geometry-layer" ref={svgRef}>
                {!analysisMode && <ReferenceImage />}
                {!analysisMode && <Grid />}
                <Wheels />
                <LinkGroup />
                <Fork />
                <Shock />
                <Drivetrain />
                <JointGroup />
                <CenterOfMass />
                {!analysisMode && <LinkPreview />}
                {analysisMode && <AxlePath />}
                {analysisMode && <ValueAxis />}
                {analysisMode && (<Trail />)}
                {analysisMode && (<AntiSquat />)}
                {analysisMode && (<AntiRise />)}
            </svg>
        </>
    );
    
};

export default GeometryLayer;