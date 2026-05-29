import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { style } from "../../config/style";
import { useRef, useEffect, useState } from "react";
import { preferences } from "../../config/preferences";

const Debug = () => {
    useUpdate("Debug");

    const cursorScale = window.devicePixelRatio;
    const outputRef = useRef(null);

    // track user scroll
    const [autoScroll, setAutoScroll] = useState(true);

    // wheel override
    useEffect(() => {
        const el = outputRef.current;
        if (!el) return;

        const handler = (e) => {
            e.preventDefault(); // required for zoom logic
            e.stopPropagation();

            if (el.scrollHeight > el.clientHeight) {
                el.scrollTop += e.deltaY;
            }

            const atBottom =
                Math.abs(el.scrollHeight - el.scrollTop - el.clientHeight) < 5;

            setAutoScroll(atBottom);
        };

        el.addEventListener("wheel", handler, { passive: false });
        return () => el.removeEventListener("wheel", handler);
    }, []);

    useEffect(() => {
        const el = outputRef.current;
        if (!el) return;

        if (autoScroll) {
            el.scrollTop = el.scrollHeight;
        }
    });

    if (preferences.getLocalStorage("view_show-logs") !== "true") return;

    return (
        <>
            <style>{`
                #output {
                    position: absolute;
                    pointer-events: none;
                    font-size: ${14 / cursorScale}px;
                    top: 0;
                    left: 0;
                    width: calc(100% - 28px);
                    padding: 7px;
                    margin: 7px;
                    border-radius: 5px;
                    height: 6em; /* original size restored */
                    line-height: 1em;
                    overflow-y: auto;
                    display: block;

                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }

                #output::-webkit-scrollbar {
                    display: none;
                }

                .output-row {
                    display: block;
                    margin-bottom: 2px;
                    white-space: pre-wrap;
                }

                .timestamp {
                    margin-right: 4px;
                }
            `}</style>

            <div id="output" ref={outputRef}>
                {store.output.messages.map((entry, i) => (
                    <div key={i} className="output-row">
                        <span className="timestamp" style={{ color: entry.message.includes("ERROR") ? style.css.color.orange : "inherit" }}>[{entry.timestamp}]</span>
                        <span className="message" style={{ color: entry.message.includes("ERROR") ? style.css.color.orange : "inherit" }}>
                            {entry.message}
                        </span>
                    </div>
                ))}
            </div>
        </>
    );
};

export default Debug;