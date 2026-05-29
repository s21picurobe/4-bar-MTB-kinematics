import { useState, useRef, useEffect } from "react";
import TravelSlider from "./TravelSlider";
import { style } from "../../config/style";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { events } from "../../engine/events";
import { kinematicUtils } from "../../engine/kinematicUtils";
import { storeUtils } from "../../engine/storeUtils";

const SuspensionTravel = ( { onError } ) => {
    useUpdate("SuspensionTravel");

    const aspectRatio = window.innerWidth / window.innerHeight;
    const sliders = store.ui.suspensionSliders;

    // nekad nav NaN
    const maxTopValue = Math.max(
        store.model.susp.shock.travel ?? 0,
        store.model.susp.fork.travel ?? 0
    );

    useEffect(() => {
        const s = store.ui.suspensionSliders;

        if (s.measurement === "%") {
            if (s.lastMeasurement !== "%") s.rear.value = 0;
            s.rear.bottomValue = 0;
            s.rear.minValue = 0;
            s.rear.topValue = 100;
            s.rear.maxValue = 100;
            if (store.ui.suspensionSliders.strokeTravelLookup) {
                s.rear.maxValue = store.ui.suspensionSliders.strokeTravelLookup[store.ui.suspensionSliders.strokeTravelLookup.length - 1].stroke / store.model.susp.shock.stroke * 100;
            }
            if (s.lastMeasurement !== "%") s.front.value = 0;
            s.front.bottomValue = 0;
            s.front.minValue = 0;
            s.front.topValue = 100;
            s.front.maxValue = 100;

            s.lastMeasurement = "%";
        } else {
            if (s.lastMeasurement !== "mm") s.rear.value = 0;
            s.rear.bottomValue = 0;
            s.rear.minValue = 0;
            s.rear.topValue = maxTopValue;
            s.rear.maxValue = store.model.susp.shock.travel;

            if (s.lastMeasurement !== "mm") s.front.value = 0;
            s.front.bottomValue = 0;
            s.front.minValue = 0;
            s.front.topValue = maxTopValue;
            s.front.maxValue = store.model.susp.fork.travel;

            s.lastMeasurement = "mm";
        }

        events.emit("SuspensionTravel");
    }, [
        sliders.measurement,
        store.model.susp.shock.travel,
        store.model.susp.fork.travel
    ]);

    const handleTravel = () => {
        try {
        if (store.ui.suspensionSliders.measurement === "%") {
            const snapshotSHOCK = store.snapshot?.model?.susp?.shock;
            if (!snapshotSHOCK?.stroke) return;

            const rearPercent = store.ui.suspensionSliders.rear.value;
            const frontPercent = store.ui.suspensionSliders.front.value;

            const targetStroke = snapshotSHOCK.stroke * rearPercent / 100;
            kinematicUtils.updateModelAtStroke(targetStroke);

            const snapshotFork = store.snapshot.model.susp.fork;
            store.model.susp.fork.ATC =
                snapshotFork.ATC - snapshotFork.travel * frontPercent / 100;

            store.model.susp.fork.travel =
                snapshotFork.travel - snapshotFork.travel * frontPercent / 100;

            kinematicUtils.applyGeometry();
            events.emit("JointGroup");
            events.emit("LinkGroup");
            events.emit("Wheels");
            events.emit("Drivetrain");
            events.emit("Fork");
            events.emit("Shock");
            events.emit("AxlePath");
            events.emit("AntiSquat");
            events.emit("AntiRise");
            events.emit("Trail");
            events.emit("Debug");
        } else {
            kinematicUtils.updateModelAtTravel(store.ui.suspensionSliders.rear.value);

            const snapshotFork = store.snapshot?.model?.susp?.fork;
            if (!snapshotFork) return;

            const frontValue = store.ui.suspensionSliders.front.value;

            store.model.susp.fork.ATC = snapshotFork.ATC - frontValue;
            store.model.susp.fork.travel = snapshotFork.travel - frontValue;

            kinematicUtils.applyGeometry();
            events.emit("JointGroup");
            events.emit("LinkGroup");
            events.emit("Wheels");
            events.emit("Drivetrain");
            events.emit("Fork");
            events.emit("Shock");
            events.emit("AxlePath");
            events.emit("AntiSquat");
            events.emit("AntiRise");
            events.emit("Trail");
            events.emit("Debug");
        }
        } catch (e) {
            onError?.(e);
        }
    };

    const handleMeasurement = () => {
        console.log('test');
        sliders.measurement = sliders.measurement === "mm" ? "%" : "mm";
        store.ui.suspensionSliders.rear.value = 0;
        store.ui.suspensionSliders.front.value = 0;
        store.ui.suspensionSliders.rear.baseValue = 0;
        store.ui.suspensionSliders.front.baseValue = 0;
        store.ui.suspensionSliders.lastMeasurement = null;
        events.emit("SuspensionTravel");
    };

    return (
        <>
            <style>{`
            #suspension-travel-slider-wrapper {
                display: flex;
                flex-direction: column;
                background-color: ${style.css.color.grey1};
                border-right: solid 0.1em ${style.css.color.grey3};
                border-left: solid 0.1em ${style.css.color.grey3};
                height: 100%;
            }
            #suspension-travel-slider-header {
                display: flex;
                align-items: center;
                flex-direction: column;
                justify-content: center;
                gap: 1ch;
                margin-top: 1ch;
            }
            #suspension-travel-sliders {
                position: relative;
                height: 100%;
                display: flex;
                flex-direction: row;
                align-items: center;
                margin-bottom: 0.5ch;
            }
            #suspension-travel-slider-gap-spacer {
                height: 100%;
                width: 1ch;
            }
            #chain-together-button, #change-measurement-button {
                height: 3ch;
                width: 6ch;
                border-radius: 3ch;
                background-color: ${style.css.color.grey1};
                display: flex;
                align-items: center;
                justify-content: center;
                line-height: 1;
                outline: ${style.css.color.grey3} solid 0.1em;
                cursor: pointer; 
            }
            #chain-together-button:hover, #change-measurement-button:hover {
                background-color: ${style.css.color.grey3};
            }
            #chain-together-button i {
                font-size: 1.2em;
                margin-top: 0.5ch;
                color: ${sliders.chained ? style.css.color.orange : style.css.color.grey5};
            }
            #change-measurement-button > i {
                font-size: 1.2em;
                margin-top: 0.5ch;
                color: ${style.css.color.grey5};
                position: relative;
            }
            #change-measurement-button > i > i {
                top: 0;
                left: 2ch;
                position: absolute;
                font-size: 0.65em;
                color: ${style.css.color.orange};
            }
            #measurement-border {
                -webkit-text-stroke: 0.2em ${style.css.color.grey1};
            }
             #change-measurement-button:hover #measurement-border {
                -webkit-text-stroke: 0.2em ${style.css.color.grey3};
            }
        `}</style>

            <div id="suspension-travel-slider-wrapper">
                <div id="suspension-travel-slider-header">
                    <div id="chain-together-button"
                        onClick={() => { sliders.chained = !sliders.chained; events.emit("SuspensionTravel"); }}>
                        <i className="fi fi-sr-link-horizontal"></i>
                    </div>

                    <div id="change-measurement-button" onClick={handleMeasurement}>
                        <i className="fi fi-sr-measuring-tape">
                            {sliders.measurement === "%" && <>
                                <i id="measurement-border" className="fi fi-sr-percentage"></i>
                                <i className="fi fi-sr-percentage"></i>
                            </>}
                            {sliders.measurement === "mm" && <>
                                <i id="measurement-border" className="fi fi-sr-value-absolute"></i>
                                <i className="fi fi-sr-value-absolute"></i>
                            </>}
                        </i>
                    </div>
                </div>

                <div id="suspension-travel-sliders">
                    <TravelSlider slider={sliders.rear} onChange={handleTravel} />
                    <div id="suspension-travel-slider-gap-spacer"></div>
                    <TravelSlider slider={sliders.front} onChange={handleTravel} />
                </div>
            </div>
        </>
    );
};

export default SuspensionTravel;
