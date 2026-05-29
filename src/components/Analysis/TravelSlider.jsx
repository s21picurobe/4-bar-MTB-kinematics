import { useEffect, useRef } from "react";
import { style } from "../../config/style";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { events } from "../../engine/events";
import { storeUtils } from "../../engine/storeUtils";

const TravelSlider = ({ slider, onChange }) => {
    useUpdate(`TravelSlider${slider.key}`);

    const masterSlider = slider;
    const slaveSlider = slider.key === "Front" ? store.ui.suspensionSliders.rear : store.ui.suspensionSliders.front;
    const measurement = store.ui.suspensionSliders.measurement;

    const barRef = useRef(null);
    const knobRef = useRef(null);
    const mouseDownRef = useRef(false);

    const handleMouseDown = () => {
        mouseDownRef.current = true;
        masterSlider.baseValue = masterSlider.value;
        slaveSlider.baseValue = slaveSlider.value;
    };

    const handleMouseUp = () => {
        mouseDownRef.current = false;
        masterSlider.baseValue = masterSlider.value;
        slaveSlider.baseValue = slaveSlider.value;
    };

    const handleMouseMove = (e) => {
        if (!mouseDownRef.current) return;
        updateKnobPosition(e.clientY);
    };

    const updateKnobPosition = (clientY) => {
        const bar = barRef.current;
        const knob = knobRef.current;
        if (!bar || !knob) return;

        const rect = bar.getBoundingClientRect();

        const knobHeight = knob.offsetHeight;
        let y = clientY - rect.top;

        y = Math.max(0, Math.min(y, rect.height));

        const worldToSlider = rect.height / masterSlider.topValue - masterSlider.bottomValue;

        if (masterSlider.topValue - y / worldToSlider > masterSlider.maxValue) {
            y = rect.height - masterSlider.maxValue * worldToSlider;
        }
        if (masterSlider.topValue - masterSlider.bottomValue - y / worldToSlider < masterSlider.minValue) {
            y = rect.height - masterSlider.minValue * worldToSlider;
        }

        masterSlider.value = Math.round((rect.height - y) / worldToSlider);
        if (store.ui.suspensionSliders.chained) {
            let newSlaveValue = slaveSlider.baseValue + masterSlider.value - masterSlider.baseValue;
            if (newSlaveValue > slaveSlider.maxValue) newSlaveValue = slaveSlider.maxValue;
            if (newSlaveValue < slaveSlider.minValue) newSlaveValue = slaveSlider.minValue;
            slaveSlider.value = newSlaveValue; 
            events.emit(`TravelSlider${slaveSlider.key}`);
        }
        const pct = 1 - (y / rect.height);

        knob.style.bottom = `calc(${pct * 100}% - 0.75ch)`;
        events.emit(`TravelSlider${slider.key}`);
    };

    useEffect(() => {
        window.addEventListener("mouseup", handleMouseUp);
        window.addEventListener("mousemove", handleMouseMove);

        return () => {
            window.removeEventListener("mouseup", handleMouseUp);
            window.removeEventListener("mousemove", handleMouseMove);
        };
    }, []);

    useEffect(() => {
        const bar = barRef.current;
        const knob = knobRef.current;
        if (!bar || !knob) return;

        const rect = bar.getBoundingClientRect();

        const knobHeight = knob.offsetHeight;

        const worldToSlider = rect.height / masterSlider.topValue - masterSlider.bottomValue;
        const y = rect.height - worldToSlider * masterSlider.value;
        events.emit("TravelSlider");
        const pct = 1 - (y / rect.height);
        // TO DO!
        // if 100% is topValue
        // if 0% is bottomValue
        // create a second knob bound check to make sure knob does not go over maxValue or below minValue
        // min value is bottomValue or bigger and max value is smaller or equal to topValue 

        knob.style.bottom = `calc(${pct * 100}% - 0.75ch)`;
    }, [masterSlider.value]);

    useEffect(() => {
        onChange();
    }, [masterSlider.value]);

    return (
        <>
            <style>{`
                .travel-slider {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    height: 100%;
                }

                .travel-slider .bar {
                    width: 0.5ch;
                    flex-grow: 1;
                    margin: 1.75ch;
                    background-color: ${style.css.color.grey4};
                    box-shadow: inset 3px 3px 3px 0px #0000005F;
                    border-radius: 0.5ch;
                    position: relative;
                }

                .travel-slider .knob {
                    position: absolute;
                    width: 3ch;
                    height: 1.5ch;
                    background-color: ${store.ui.suspensionSliders.chained ? style.css.color.orange : style.css.color.grey5};
                    outline: ${style.css.color.grey1} solid 0.1em; 
                    border-radius: 0.5ch;
                    left: -1.25ch;
                    cursor: pointer;
                    bottom: -0.75ch;
                }

                .travel-slider .label {
                    padding: 0.5ch;
                    width: 3ch;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                }
            `}</style>

            <div className="travel-slider">
                <div className="bar" ref={barRef}>
                    <div
                        className="knob"
                        ref={knobRef}
                        onMouseDown={handleMouseDown}
                    ></div>
                </div>
                <div className="label">
                    {Math.round(masterSlider.value)}
                    <br />
                    {measurement}
                </div>
            </div>
        </>
    );
};

export default TravelSlider;
