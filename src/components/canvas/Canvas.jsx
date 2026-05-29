import { useEffect, useRef, useState } from "react";
import { style } from "../../config/style";
import { store } from "../../engine/store";
import { events } from "../../engine/events";
import GeometryLayer from "./GeometryLayer";
import { useCanvas } from "./useCanvas";
import { useUpdate } from "../../engine/useUpdate";
import Debug from "./Debug";
import Output from "./Output";

const Canvas = ({ children }) => {
    useUpdate("Canvas");
    const {canvasRef, svgRef} = useCanvas();
    store.canvas.ref = canvasRef;

    const handleContextMenu = (e) => {
        if (store.model.JOINT.onEdit) return;
        e.preventDefault();
        store.ui.CONTEXTMENU.resetAll();
        store.ui.CONTEXTMENU.canvas.anchor = { x: e.clientX, y: e.clientY };
        store.ui.CONTEXTMENU.canvas.active = true;
        store.ui.CONTEXTMENU.canvas.containerRef = canvasRef;
        store.ui.CONTEXTMENU.canvas.svg.x = store.mouse.canvas.x;
        store.ui.CONTEXTMENU.canvas.svg.y = store.mouse.canvas.y;
        events.emit("ContextMenu_Canvas");

        if (store.model.susp.fork.preview) {
            store.model.susp.fork.reset();
            events.emit("Fork");
        }
    }

    return (
        <>
            <style>{`
                #canvas {
                    position: relative;
                    height: 100%;
                    width: 100%;
                    pointer-events: auto;
                }
            `}</style>
            <div
                id="canvas"
                ref={canvasRef}
                onContextMenu={handleContextMenu}
            >
                <GeometryLayer svgRef={svgRef}/>
                <Output />
                <Debug />
            </div>
        </>
    )
}

export default Canvas;