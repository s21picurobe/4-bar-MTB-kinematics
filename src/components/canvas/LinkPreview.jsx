import React, { useEffect, useState, useRef } from "react";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { events } from "../../engine/events";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { style } from "../../config/style";

const LinkPreview = () => {
    useUpdate("LinkPreview");

    const active = store.ui.linkPreview.line.active;
    const x0 = store.ui.linkPreview.line.start.x;
    const y0 = store.ui.linkPreview.line.start.y;
    const x1 = store.ui.linkPreview.line.end.x;
    const y1 = store.ui.linkPreview.line.end.x;
    const joint0Id = store.ui.linkPreview.line.start.jointId;

    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = storeUtils.getScale();

    const linkStore = store.model.LINK.store;
    const jointStore = store.model.JOINT.store;

    const circleRef = useRef(null);
    const [originHovered, setOriginHovered] = useState(false);

    const origin = {
        x: x0 ?? jointStore[joint0Id]?.x,
        y: y0 ?? jointStore[joint0Id]?.y
    };

    const preview = {
        x: store.mouse.canvas.x,
        y: store.mouse.canvas.y
    }

    const r = LINK_WIDTH / 5;

    const handleCloseClick = () => {
        store.ui.linkPreview.line.reset();
        events.emit("Canvas")
    }

    useEffect(() => {
        setOriginHovered(false);
        if (circleRef.current) {
            circleRef.current.addEventListener("click", handleCloseClick);
        }
        return () => {
            if (circleRef.current) {
                circleRef.current.addEventListener("click", handleCloseClick);
            }
        }
    }, [active]);

    if (!active) return;

    store.ui.linkPreview.line.end.x = preview.x;
    store.ui.linkPreview.line.end.y = preview.y;

    return (
        <g>
            {(
                <path
                    d={`M ${origin.x} ${origin.y} L ${preview.x} ${preview.y}`}
                    stroke={style.css.color.orange}
                    strokeDasharray={`${scale * 4} ${scale * 4}`}
                    strokeWidth={STROKE_SIZE * scale}
                    fill="none"
                />
            )}

            <circle
                ref={circleRef}
                cx={origin.x}
                cy={origin.y}
                r={r * scale}
                opacity="0.01"
                pointerEvents="all"
                onMouseEnter={() => setOriginHovered(true)}
                onMouseLeave={() => setOriginHovered(false)}
                cursor="pointer"
            />

            <circle
                cx={origin.x}
                cy={origin.y}
                r={originHovered ? r * scale : r / 4 * scale}
                strokeWidth={1 * scale}
                fill={originHovered ? "red" : style.css.color.orange}
                pointerEvents="none"
            />

            {originHovered && (
                <text
                    x={origin.x}
                    y={origin.y}
                    fontSize={LINK_WIDTH / 3 * scale}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                    pointerEvents="none"
                    style={{ userSelect: "none" }}
                    dy="0.089em"
                >
                    
                </text>
            )}
        </g>
    );
};

export default LinkPreview;