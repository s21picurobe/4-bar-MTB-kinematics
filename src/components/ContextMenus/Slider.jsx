import { useEffect, useRef, useState } from "react";
import { style } from "../../config/style";
import { events } from "../../engine/events";

const Slider = ({ min = 0, max = 100, defaultValue = 50, decimals = 0, localStorageKey}) => {
    const mouseDown = useRef(false);
    const knobRef = useRef(null);
    const barRef = useRef(null);
    const labelRef = useRef(null);

    const [value, setValue] = useState(
        Number(defaultValue.toFixed(decimals))
    );

    const valueToPercent = (v) => ((v - min) / (max - min)) * 100;
    const percentToValue = (p) => min + (p / 100) * (max - min);

    const updateUI = (percentage) => {
        const pct = Math.max(0, Math.min(100, percentage));

        if (knobRef.current)
            knobRef.current.style.left = `calc(${pct}% - 0.5em)`;

        if (labelRef.current)
            labelRef.current.style.left = `calc(${pct}% - 1em)`;

        if (barRef.current)
            barRef.current.style.background =
                `linear-gradient(90deg, ${style.css.color.orange} 0%, ${style.css.color.orange} ${pct}%, ${style.css.color.grey4} ${pct}%, ${style.css.color.grey4} 100%)`;
    };

    const updateFromPosition = (clientX) => {
        if (!barRef.current) return;

        const rect = barRef.current.getBoundingClientRect();
        const x = clientX - rect.left;

        const clamped = Math.max(0, Math.min(x, rect.width));
        const percentage = (clamped / rect.width) * 100;

        const newValue = percentToValue(percentage);

        const step = 1 / Math.pow(10, decimals);
        const snapped = Math.round(newValue / step) * step;
        const rounded = Number(snapped.toFixed(decimals));

        setValue(rounded);
        localStorage.setItem(localStorageKey, rounded);
        events.emit("GeometryLayer");
        events.emit("JointGroup");
        events.emit("LinkGroup");
        events.emit("ReferenceImage");
        updateUI(valueToPercent(rounded));
    };


    // Mouse
    const handleMouseMove = (e) => {
        if (!mouseDown.current) return;
        updateFromPosition(e.clientX);
    };

    const handleMouseDown = () => {
        mouseDown.current = true;
    };

    const handleMouseUp = () => {
        mouseDown.current = false;
        events.emit("ContextMenuGroup");
    };

    // Touch - will probably remove touch for now
    // yeah no touch - no time
    const handleTouchStart = () => {
        mouseDown.current = true;
    };

    const handleTouchMove = (e) => {
        if (!mouseDown.current) return;
        updateFromPosition(e.touches[0].clientX);
    };

    const handleTouchEnd = () => {
        mouseDown.current = false;
        events.emit("ContextMenuGroup");
    };

    useEffect(() => {
        window.addEventListener("mouseup", handleMouseUp);
        window.addEventListener("mousemove", handleMouseMove);

        window.addEventListener("touchend", handleTouchEnd);
        window.addEventListener("touchmove", handleTouchMove, { passive: false });

        return () => {
            window.removeEventListener("mouseup", handleMouseUp);
            window.removeEventListener("mousemove", handleMouseMove);

            window.removeEventListener("touchend", handleTouchEnd);
            window.removeEventListener("touchmove", handleTouchMove);
        };
    }, []);

    useEffect(() => {
        const pct = valueToPercent(defaultValue);
        updateUI(pct);
    }, []);

    return (
        <>
            <style>{`
                .slider {
                    width: calc(100% - 0.5em);
                    padding-top: 2em;
                    padding-left: 0.25em;
                    padding-right: 0.25em;
                    padding-bottom: 0.5em;
                }
                .slider .bar {
                    position: relative;
                    width: 100%;
                    height: 0.15em;
                    background: ${style.css.color.grey4};
                }
                .slider .bar .knob {
                    position: absolute;
                    height: 1em;
                    width: 1em;
                    background-color: ${style.css.color.orange};
                    top: -0.425em;
                    border-radius: 0.5em;
                    outline: ${style.css.color.grey2} solid 0.2em;
                    cursor: pointer;
                    touch-action: none; /* IMPORTANT for mobile dragging */
                }
                .slider .bar .label {
                    position: absolute;
                    top: -1.75em;
                    width: 2em;
                    display: flex;
                    justify-content: center;
                    color: ${style.css.color.orange};
                }
            `}</style>

            <div className="slider">
                <div className="bar" ref={barRef}>
                    <div className="label" ref={labelRef}>{value}</div>
                    <div
                        className="knob"
                        ref={knobRef}
                        onMouseDown={handleMouseDown}
                        onTouchStart={handleTouchStart}
                    ></div>
                </div>
            </div>
        </>
    );
};

export default Slider;