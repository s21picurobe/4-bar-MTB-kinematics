import { useRef, useState, useLayoutEffect, useEffect } from "react";
import { style } from "../config/style";
import { store } from "../engine/store";
import { useUpdate } from "../engine/useUpdate";
import ContextMenu from "./ContextMenus/ContextMenu";
import { events } from "../engine/events";
import { preferences } from "../config/preferences";
import { dbUtils } from "../engine/dbUtils";
import ConfigInput from "./ConfigInput";
import { storeUtils } from "../engine/storeUtils";

const ReferenceImageSetup = () => {
    useUpdate("ReferenceImageSetup");

    const containerRef = useRef(null);
    const imgRef = useRef(null);

    const [scale, setScale] = useState(store.ui.referenceImage.preview.scale);
    const [pos, setPos] = useState({
        x: store.ui.referenceImage.preview.x,
        y: store.ui.referenceImage.preview.y
    });

    const scaleRef = useRef(scale);
    const posRef = useRef(pos);

    useEffect(() => { scaleRef.current = scale }, [scale]);
    useEffect(() => { posRef.current = pos }, [pos]);

    const isDragging = useRef(false);
    const dragStart = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const img = imgRef.current;
        const container = containerRef.current;
        if (!img || !container) return;

        const applyFit = () => {
            const naturalW = img.naturalWidth;
            const naturalH = img.naturalHeight;

            const contW = container.clientWidth;
            const contH = container.clientHeight;

            const fitScale = contW / naturalW;

            const scaledW = naturalW * fitScale;
            const scaledH = naturalH * fitScale;

            const centeredX = (contW - scaledW) / 2;
            const centeredY = (contH - scaledH) / 2;

            const isDefault =
                store.ui.referenceImage.preview.scale === 1 &&
                store.ui.referenceImage.preview.x === 0 &&
                store.ui.referenceImage.preview.y === 0;

            if (isDefault) {
                setScale(fitScale);
                setPos({ x: centeredX, y: centeredY });

                scaleRef.current = fitScale;
                posRef.current = { x: centeredX, y: centeredY };

                store.ui.referenceImage.preview.scale = fitScale;
                store.ui.referenceImage.preview.x = centeredX;
                store.ui.referenceImage.preview.y = centeredY;
            }
        };

        if (img.complete) applyFit();
        else img.onload = applyFit;
    }, [store.ui.referenceImage.url]);

    const handleWheel = (e) => {
        e.preventDefault();
        store.ui.CONTEXTMENU.blueprint.active = false;

        const zoomFactor = 1.1;
        const container = containerRef.current;

        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const oldScale = scaleRef.current;
        const { x: posX, y: posY } = posRef.current;

        let newScale = e.deltaY < 0 ? oldScale * zoomFactor : oldScale / zoomFactor;
        newScale = Math.min(Math.max(newScale, 0.05), 20);

        const offsetX = mouseX - posX;
        const offsetY = mouseY - posY;

        const ratio = newScale / oldScale;

        const newX = mouseX - offsetX * ratio;
        const newY = mouseY - offsetY * ratio;

        setScale(newScale);
        setPos({ x: newX, y: newY });

        scaleRef.current = newScale;
        posRef.current = { x: newX, y: newY };

        store.ui.referenceImage.preview.scale = newScale;
        store.ui.referenceImage.preview.x = newX;
        store.ui.referenceImage.preview.y = newY;
    };

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const wheelHandler = (e) => handleWheel(e);
        el.addEventListener("wheel", wheelHandler, { passive: false });
        return () => el.removeEventListener("wheel", wheelHandler);
    }, []);

    const handleMouseDown = (e) => {
        if (e.button !== 1) return;
        isDragging.current = true;
        dragStart.current = {
            x: e.clientX - posRef.current.x,
            y: e.clientY - posRef.current.y
        };
        store.ui.CONTEXTMENU.blueprint.active = false;
    };

    const handleMouseMove = (e) => {
        if (!isDragging.current) return;
        const newX = e.clientX - dragStart.current.x;
        const newY = e.clientY - dragStart.current.y;
        setPos({ x: newX, y: newY });
        posRef.current = { x: newX, y: newY };
    };

    const handleMouseUp = (e) => {
        if (e.button !== 1) return;
        isDragging.current = false;
        store.ui.referenceImage.preview.x = posRef.current.x;
        store.ui.referenceImage.preview.y = posRef.current.y;
    };

    const imageX = useRef(null);
    const imageY = useRef(null);
    const bbMarkerRef = useRef(null);
    const rearAxleMarkerRef = useRef(null);

    const handleContextMenu = (e) => {
        e.preventDefault();
        store.ui.CONTEXTMENU.resetAll();
        if (!store.ui.referenceImage.url) return;
        store.ui.CONTEXTMENU.blueprint.anchor = {
            x: e.clientX - containerRef.current.getBoundingClientRect().left,
            y: e.clientY - containerRef.current.getBoundingClientRect().top
        };
        store.ui.CONTEXTMENU.blueprint.active = true;
        store.ui.CONTEXTMENU.blueprint.containerRef = containerRef;
        events.emit("ContextMenu_Canvas");

        const containerRect = containerRef.current.getBoundingClientRect();
        const mouseX = e.clientX - containerRect.left;
        const mouseY = e.clientY - containerRect.top;
        const layerX = mouseX - posRef.current.x;
        const layerY = mouseY - posRef.current.y;
        imageX.current = layerX / scaleRef.current;
        imageY.current = layerY / scaleRef.current;
    };

    const setMarker = (ref, x, y) => {
        ref.current.style.left = `${x}px`;
        ref.current.style.top = `${y}px`;
        ref.current.style.transform = "translate(-50%, -50%)";
        ref.current.style.display = "block";
    };

    const handlePositionBB = () => {
        localStorage.setItem("reference-image_bb-x", imageX.current);
        localStorage.setItem("reference-image_bb-y", imageY.current);
        setMarker(bbMarkerRef, imageX.current, imageY.current);
        store.ui.CONTEXTMENU.blueprint.reset();
        imageX.current = null;
        imageY.current = null;
    };

    const handlePositionRearAxle = () => {
        localStorage.setItem("reference-image_rear-axle-x", imageX.current);
        localStorage.setItem("reference-image_rear-axle-y", imageY.current);
        setMarker(rearAxleMarkerRef, imageX.current, imageY.current);
        store.ui.CONTEXTMENU.blueprint.reset();
        imageX.current = null;
        imageY.current = null;
    };

    useLayoutEffect(() => {
        if (bbMarkerRef.current) {
            const bbX = Number(preferences.getLocalStorage("reference-image_bb-x"));
            const bbY = Number(preferences.getLocalStorage("reference-image_bb-y"));
            if (bbX && bbY) setMarker(bbMarkerRef, bbX, bbY);
        }
        if (rearAxleMarkerRef.current) {
            const raX = Number(preferences.getLocalStorage("reference-image_rear-axle-x"));
            const raY = Number(preferences.getLocalStorage("reference-image_rear-axle-y"));
            if (raX && raY) setMarker(rearAxleMarkerRef, raX, raY);
        }
    }, []);

    return (
        <>
            <style>{`
                .dialog {
                    position: absolute;
                    top: 0;
                    left: 0;
                    height: 100%;
                    width: 100%;
                    overflow: hidden;
                    user-select: none;
                    cursor: default;
                    background-color: ${style.css.color.grey2};
                    background-image:
                        linear-gradient(45deg, ${style.css.color.grey1} 25%, transparent 25%),
                        linear-gradient(45deg, transparent 75%, ${style.css.color.grey1} 75%),
                        linear-gradient(45deg, ${style.css.color.grey1} 25%, transparent 25%),
                        linear-gradient(45deg, transparent 75%, ${style.css.color.grey1} 75%);
                    background-size: 20px 20px;
                    background-position: -10px -10px, -10px -10px, 0 0, 0 0;
                }
                .image-layer {
                    position: absolute;
                    top: 0;
                    left: 0;
                    will-change: transform;
                    transform-origin: 0 0;
                }
                .image-layer img {
                    display: block;
                    width: auto;
                    height: auto;
                    max-width: none;
                    max-height: none;
                    cursor: crosshair;
                }
                .image-marker {
                    background-color: red;
                    outline: white solid 2px;
                    position: absolute;
                    height: 10px;
                    width: 10px;
                    border-radius: 10px;
                    display: none;
                    cursor: crosshair;
                }
                .dialog #reference-image-input-wrapper {
                    background-color: ${style.css.color.grey1};
                    display: block;
                    position: absolute;
                    padding: 0.25em 0.25em 0em 0.25em;
                    border-radius: 0.5em;
                    top: 0.5em;
                    left: 0.5em;
                }
            `}</style>

            <div
                className="dialog"
                ref={containerRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onContextMenu={handleContextMenu}
            >
                <div
                    className="image-layer"
                    style={{
                        transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`
                    }}
                >
                    {store.ui.referenceImage.url && <img ref={imgRef} src={store.ui.referenceImage.url} alt="reference" />}
                    {store.ui.referenceImage.url && <div ref={bbMarkerRef} className="image-marker"></div>}
                    {store.ui.referenceImage.url && <div ref={rearAxleMarkerRef} className="image-marker"></div>}
                </div>
                <div id="reference-image-input-wrapper">
                    <ConfigInput id="reference-image_CS" valueFunction={storeUtils.saveConfigForkAtc} label="CS" unit="mm" maxLength={3} min={300} max={700} type="text" inputMode="decimal" stopInitialDance={true} />
                </div>
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.blueprint}>
                    <div onClick={handlePositionBB}><span className="fi fi-sr-square-crosshair context-menu-icon"></span>Position BB</div>
                    <div onClick={handlePositionRearAxle}><span className="fi fi-sr-square-crosshair context-menu-icon"></span>Position rear axle</div>
                </ContextMenu>
            </div>
        </>
    );
};

export default ReferenceImageSetup;