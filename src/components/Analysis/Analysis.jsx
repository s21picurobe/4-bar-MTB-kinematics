//Used an AI model Sonnet 4.6 @ claude.ai, due to time constraint.

import React, { useEffect, useState } from "react";
import { style } from "../../config/style";
import { store } from "../../engine/store";
import { events } from "../../engine/events";
import { useUpdate } from "../../engine/useUpdate";
import GeometryLayer from "../canvas/GeometryLayer";
import { useCanvas } from "../canvas/useCanvas";
import SuspensionTravel from "./SuspensionTravel";
import { storeUtils } from "../../engine/storeUtils";
import { kinematicUtils } from "../../engine/kinematicUtils";
import LeverageRate from "./LeverageRate";
import ChainGrowth from "./ChainGrowth";
import Output from "../canvas/Output";

class ErrorBoundary extends React.Component {
    componentDidCatch(e) { this.props.onError(e); }
    render() { return this.props.children; }
}

const validate = () => {
    const SHOCK = store.model.susp.shock;
    const FORK = store.model.susp.fork;
    const JOINTS = store.model.JOINT.store;
    const suspensionLinks = storeUtils.getSuspensionLinks();

    if (!SHOCK.visible) throw new Error("CONFIG_ERROR: Shock not configured.");
    if (!FORK.visible) throw new Error("CONFIG_ERROR: Fork not configured.");
    if (!JOINTS["3"].visible) throw new Error("MODEL_ERROR: Rear wheel not positioned.");
    if (!JOINTS["2"].visible) throw new Error("CONFIG_ERROR: Front wheel not positioned.");
    if (JOINTS[SHOCK.start.jointId].anchored && JOINTS[SHOCK.end.jointId].anchored) throw new Error("MODEL_ERROR: Shock misconstrained.");
    if (!(suspensionLinks.length === 1 || suspensionLinks.length === 3)) throw new Error("MODEL_ERROR: Suspension requires 1 or 3 suspension links.");
};

const Analysis = ({ children }) => {
    useUpdate("Analysis");
    const [error, setError] = useState(() => {
        try {
            validate();
            return null;
        } catch (e) {
            console.error(e);
            return e?.message ?? "Unspecified error occurred.";
        }
    });

    const JOINTS = store.model.JOINT.store;

    const drawingLeft =
        JOINTS["3"].x -
        store.model.wheels.r.rimDiameter / 2 -
        store.model.wheels.r.tyreHeight;
    const drawingRight =
        JOINTS["2"].x +
        store.model.wheels.f.rimDiameter / 2 +
        store.model.wheels.f.tyreHeight;

    const width = drawingRight - drawingLeft + 200;
    const { canvasRef, svgRef } = useCanvas(width, -drawingLeft + 100);

    const handleError = (e) => {
        setError(e.message);
    };

    useEffect(() => {
        try {
            store.flags.geometryLayer.analysisMode = true;
            store.snapshot.model = storeUtils.deepClone(store.model);
            kinematicUtils.getRearSuspensionTravel();
            console.log(store.ui.suspensionSliders.strokeTravelLookup);
            events.emit("LeverageRate");
            events.emit("ChainGrowth");
            events.emit("AxlePath");
            events.emit("AntiSquat");
            events.emit("AntiRise");
            events.emit("Trail");
            events.emit("Debug");
        } catch (e) {
            handleError(e);
        }
        return () => {
            store.flags.geometryLayer.ignore = true;
            if (store.snapshot.model) {
                store.model = storeUtils.deepClone(store.snapshot.model);
                console.log(store.model);
                store.snapshot.model = null;
            }
        };
    }, []);

    useEffect(() => {
        const onResize = () => events.emit("Analysis");
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    if (error) return (
        <>
            <style>{`
                #analysis-error {
                    position: relative;
                    height: 100%;
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background-color: ${style.css.color.grey1};
                    flex-direction: column;
                    gap: 1ch;
                }
                #analysis-error i {
                    font-size: 2em;
                    color: ${style.css.color.orange};
                }
                #analysis-error p {
                    color: ${style.css.color.grey5};
                    font-size: 0.9em;
                }
            `}</style>
            <div id="analysis-error">
                <i className="fi fi-sr-triangle-warning"></i>
                <p>Unconstrained model. Can't analyse.</p>
            </div>
        </>
    );

    return (
        <>
            <style>{`
                #analysis {
                    position: relative;
                    height: 100%;
                    width: 100%;
                    pointer-events: auto;
                    background-color: ${style.css.color.grey1};
                    display: flex;
                    flex-direction: row;
                }
                #analysis-geometry-layer-container {
                    position: relative;
                    background-color: ${style.css.color.grey2};
                    flex: 1;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                }
                #chart-container {
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                    height: 100%;
                }
            `}</style>
            <div id="analysis">
                <div id="analysis-geometry-layer-container" ref={canvasRef}>
                    <ErrorBoundary onError={handleError}>
                        <GeometryLayer svgRef={svgRef} onError={handleError} />
                    </ErrorBoundary>
                </div>
                <ErrorBoundary onError={handleError}>
                    <SuspensionTravel onError={handleError} />
                </ErrorBoundary>
                <div id="chart-container">
                    <ErrorBoundary onError={handleError}>
                        <LeverageRate />
                    </ErrorBoundary>
                    <ErrorBoundary onError={handleError}>
                        <ChainGrowth />
                    </ErrorBoundary>
                </div>
            </div>
            <Output />
        </>
    );
}

export default Analysis;