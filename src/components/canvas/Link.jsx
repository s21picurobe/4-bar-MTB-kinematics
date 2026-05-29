import React, { useRef, useEffect } from "react";
import { generateLinkGeometry } from "./linkUtils";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { events } from "../../engine/events";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import { style } from "../../config/style";

const Link = ({ id }) => {
    useUpdate(`Link${id}`); // render trigger

    const link = store.model.LINK.store[id];
    const jointStore = store.model.JOINT.store;
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;
    const scale = storeUtils.getScale();
    const points = link?.jointIds.map(jId => ({ x: jointStore[jId].x, y: jointStore[jId].y }));
    const canvas = store.mouse.canvas;
    const rearBrake = id === store.model.brakes.r.linkId;
    const anchored = storeUtils.linkAnchored(id);
    const seattube = id === store.model.geo.ST.linkId;
    const suspensionLink = storeUtils.isSuspensionLink(id);
    const headtube = link?.jointIds.includes("4") && link?.jointIds.includes("5");
    const analysisMode = store.flags.geometryLayer.analysisMode;

    const gRef = useRef(null);

    //const linkAnchored = storeUtils.linkAnchored(id);
    //const linkHighlighted = store.links.highlightedLink === id;
    //const brakeLink = store.brakeF.linkId === Number(id) || store.brakeR.linkId === Number(id);
    //const geoLink = store.geo.headtube.linkId === Number(id) || store.geo.seattube.linkId === Number(id);

    let color = "rgba(255, 255, 255,";
    if (suspensionLink) color = "rgba(250, 64, 141, ";
    if (rearBrake) color = "rgba(64, 250, 79, ";
    if (anchored) color = "rgba(64, 79, 250, ";
    if (analysisMode && anchored) color = "rgba(255, 255, 255, ";
    const strokeColor = analysisMode ? `${color} ${Number(preferences.getLocalStorage("view_link-opacity")) + 0.2})` : `${color} 1)`;
    const fillColor = `${color} ${Number(preferences.getLocalStorage("view_link-opacity"))})`
    
    /*if (link?.focus) {
        if (linkAnchored) {
            if (linkHighlighted) {
                polygonFillColor = "rgba(234, 214, 83, 0.9)"
            } else {
                polygonFillColor = "rgba(234, 214, 83, 0.6)"
            }
        } else {
            if (brakeLink) {
                if (linkHighlighted) {
                    polygonFillColor = "rgba(0, 255, 72, 0.9)"
                } else {
                    polygonFillColor = "rgba(0, 255, 72, 0.6)"
                }
            } else {
                if (linkHighlighted) {
                    polygonFillColor = "rgba(0, 8, 255, 0.9)"
                } else {
                    polygonFillColor = "rgba(0, 8, 255, 0.6)"
                }
            }
        }
    } else {
        polygonFillColor = "rgba(157, 157, 157, 0.7)";
    }*/

    if (store.ui.linkPreview.polygon.linkId === id) points.push({ x: canvas.x, y: canvas.y });

    const path = generateLinkGeometry(points, {
        fillColor: fillColor,
        strokeColor: strokeColor,
        strokeDashArray: store.ui.linkPreview.polygon.linkId === id ? `${4 * scale} ${4 * scale}` : "none",
        strokeWidth: STROKE_SIZE * scale,
        width: LINK_WIDTH / 4 * scale,
        pointerEvents: store.ui.linkPreview.polygon.linkId === id || analysisMode ? "none" : "visible",
    });

    const handleAddJoint = () => {
        store.ui.linkPreview.polygon.linkId = id;
        store.ui.linkPreview.polygon.active = true;
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleAnchorAllJointsOfLink = () => {
        storeUtils.anchorAllJointsOfLink(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleDisanchorAllJointsOfLink = () => {
        storeUtils.disanchorAllJointsOfLink(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleAssignSeattube = () => {
        storeUtils.assignSeattubeLink(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleAssignRearBrake = () => {
        storeUtils.assignRearBrakeLink(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleDeleteLink = () => {
        storeUtils.deleteLink(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleBringToFront = () => {
        storeUtils.bringLinkToFront(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleSendToBack = () => {
        storeUtils.sendLinkToBack(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    if (!link || !link.visible) return;

    const remoteChildren = (<>
        {!headtube && <div onClick={handleAddJoint}><span className="fi fi-sr-chart-network context-menu-icon"></span>Add joint</div>}
        {!headtube && <div onClick={handleAnchorAllJointsOfLink}><span className="fi fi-sr-anchor context-menu-icon"></span>Anchor joints</div>}
        {!headtube && <div onClick={handleDisanchorAllJointsOfLink}><span className="fi fi-sr-ship context-menu-icon"></span>Disanchor joints</div>}
        {!headtube && link.jointIds.length === 2 && <span></span>}
        {!headtube && link.jointIds.length === 2 && !suspensionLink && <div onClick={handleAssignSeattube} style={{ color: seattube ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-tags context-menu-icon"></span>Assign seattube</div>}
        {!headtube && suspensionLink && <div onClick={handleAssignRearBrake} style={{ color: rearBrake ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-tags context-menu-icon"></span>Assign rear brake</div>}
        {!headtube && <span></span>}
        <div onClick={handleBringToFront}><span className="fi fi-sr-arrow-to-top context-menu-icon"></span>Bring to front</div>
        <div onClick={handleSendToBack}><span className="fi fi-sr-arrow-to-bottom context-menu-icon"></span>Send to back</div>
        {!headtube && <span></span>}
        {!headtube && <div style={{ color: style.css.color.red }} onClick={handleDeleteLink}><span className="fi fi-sr-trash-xmark context-menu-icon"></span>Delete link</div>}
    </>)

    return (
        <>
            <g
                onContextMenu={(e) => {
                    if (store.ui.linkPreview.line.active) store.ui.linkPreview.line.reset();
                    if (store.ui.linkPreview.polygon.active) store.ui.linkPreview.polygon.reset();
                    if (store.model.susp.fork.preview) store.model.susp.fork.preview = false;

                    store.ui.CONTEXTMENU.resetAll();
                    store.ui.CONTEXTMENU.geometry.containerRef = store.canvas.ref;
                    store.ui.CONTEXTMENU.geometry.remoteChildren = remoteChildren;
                    store.ui.CONTEXTMENU.geometry.anchor = { x: e.clientX, y: e.clientY };
                    store.ui.CONTEXTMENU.geometry.active = true;
                    store.ui.CONTEXTMENU.geometry.svg.x = store.mouse.canvas.x;
                    store.ui.CONTEXTMENU.geometry.svg.y = store.mouse.canvas.y;

                    if (store.model.JOINT.selectedJointId) {
                        const jointId = store.model.JOINT.selectedJointId;
                        store.model.JOINT.selectedJointId = null;
                        events.emit(`Joint${jointId}`);
                        events.emit("PrecisionEdit");
                    }

                    e.preventDefault();
                    e.stopPropagation();
                }}
                key={id}
                ref={gRef}
                dangerouslySetInnerHTML={{ __html: path }}
                pointerEvents="none"
            />
            {store.ui.linkPreview.polygon.linkId === id && <circle
                cx={canvas.x}
                cy={canvas.y}
                r={LINK_WIDTH / 5.5 * scale}
                fill="none"
                stroke={style.css.color.orange}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents="none"
            />}
        </>
    );
};

export default Link;