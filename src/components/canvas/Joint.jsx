import React, { useState, useRef, useEffect } from "react";
import { store } from "../../engine/store";
import { storeUtils } from "../../engine/storeUtils";
import { useUpdate } from "../../engine/useUpdate";
import { events } from "../../engine/events";
import { preferences } from "../../config/preferences";
import { style } from "../../config/style";
import ContextMenu from "../ContextMenus/ContextMenu";


const Joint = ({ id }) => {
    useUpdate(`Joint${id}`); // render trigger
    const analysisMode = store.flags.geometryLayer.analysisMode;
    const LINK_WIDTH = Number(preferences.getLocalStorage("view_link-width"));
    const STROKE_SIZE = LINK_WIDTH / 40;

    const x = store.model.JOINT.store[id]?.x;
    const y = store.model.JOINT.store[id]?.y;
    const visible = store.model.JOINT.store[id]?.visible;
    const anchored = store.model.JOINT.store[id]?.anchored;
    const scale = storeUtils.getScale();
    const [jointHovered, setJointHovered] = useState(false);
    const circleRef = useRef(null);
    const type = store.model.JOINT.store[id]?.type;
    const r = analysisMode ? LINK_WIDTH / 11 : LINK_WIDTH / 5.5;
    const upperIdler = store.model.dtrain.idler.upper.jointId === id;
    const linkCount = storeUtils.linkCountOfJoint(id);
    const allowJointAsPreviewEndpoint = id !== "2" && (id !== "4" || linkCount < 2);
    const shockJoint = id === store.model.susp.shock.start.jointId || id === store.model.susp.shock.end.jointId;
    const constraint = store.model.JOINT.store[id]?.constraint;

    const handleCreateLink = (e) => {
        const linkPreview = store.ui.linkPreview.line;
        linkPreview.start.jointId = id;
        linkPreview.active = true;
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleAnchorJoint = () => {
        storeUtils.anchorJoint(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleAssignUpperIdler = () => {
        storeUtils.assignUpperIdlerJoint(id);
        store.ui.CONTEXTMENU.geometry.reset();
    }; 

    const handleSplitJoint = () => {
        storeUtils.splitJoint(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handlePositionFork = () => {
        const FORK = store.model.susp.fork;
        if (FORK.ATC && FORK.travel && FORK.offset) {
            store.model.susp.fork.preview = true;
        } else {
            store.output.addMessage("CONFIG_ERROR: Fork undefined.");
            events.emit("Debug");
        }
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handlePositionShock = () => {
        storeUtils.positionShock(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleDeleteJoint = () => {
        storeUtils.deleteJoint(id);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const handleChangeType = (newType) => {
        if (newType === type) return;
        storeUtils.changeJointType(id, newType);
        store.ui.CONTEXTMENU.geometry.reset();
    };

    const openBreakout = (e, contextMenu, remoteChildren) => {
        const rect = e.target.getBoundingClientRect();
        contextMenu.parent = e.target;
        contextMenu.containerRef = store.canvas.ref;
        contextMenu.remoteChildren = remoteChildren;
        contextMenu.anchor = { x: rect.width, y: 0 }
        contextMenu.active = true;
        events.emit(contextMenu.emitKey);
    }

    const closeBreakout = (contextMenu) => {
        contextMenu.reset();
    }

    const handleInput = (e) => {
        const input = e.target;
        const pos = input.selectionStart;

        let value = input.value.replace(",", ".");
        value = value.replace(/[^0-9.\-]/g, "");

        if (value.indexOf("-") > 0) {
            value = value.replace("-", "");
        }

        const parts = value.split(".");
        if (parts.length > 2) {
            value = parts[0] + "." + parts[1];
        }

        if (parts[1] && parts[1].length > 1) {
            value = parts[0] + "." + parts[1][0];
        }

        input.value = value;

        const newPos = Math.min(pos, input.value.length);
        input.setSelectionRange(newPos, newPos);
    };

    const handleUpdatePosition = () => {
        if (!inputX.current || !inputY.current) return;
        const valueX = Number(inputX.current.value);
        const valueY = Number(inputY.current.value);
        const joint = store.model.JOINT.store[id];
        if (valueX !== null) {
            joint.x = joint.constraint ? joint.constraint.x(valueX, valueY) : valueX;
            let stringValueX = String(joint.x);
            if (!stringValueX.includes('.')) stringValueX += '.0';
            events.emit(`Joint${id}`);
            storeUtils.emitForLinksOfJoint(id);
            inputX.current.value = stringValueX;
        }
        if (valueY !== null) {
            joint.y = joint.constraint ? joint.constraint.y(valueX, valueY) : valueY;
            let stringValueY = String(joint.y);
            if (!stringValueY.includes('.')) stringValueY += '.0';
            events.emit(`Joint${id}`);
            storeUtils.emitForLinksOfJoint(id);
            inputY.current.value = stringValueY;
        }
        if (id === "2" || id === "3") events.emit("Wheels");
        if (id === "2") {
            console.log(store.model.JOINT.store["2"].constraint.after);
            store.model.JOINT.store["2"].constraint.after();
        }
        events.emit("Drivetrain");
        events.emit("ReferenceImage");
    };

    const handleUpdateHeadAngle = () => {
        if (!inputAngle.current) return;
        let angle = Number(inputAngle.current.value);
        //if (angle > 80) {angle = 80; inputAngle.current.value = 80; store.output.addMessage("INPUT_ERROR: ∠∈[50;80]"); events.emit("Output");};
        //if (angle < 50) {angle = 50; inputAngle.current.value = 50; store.output.addMessage("INPUT_ERROR: ∠∈[50;80]"); events.emit("Output");};
        storeUtils.forkFromHeadAngle(angle);
    };

    const remoteChildrenJointType = useRef(null);
    const remoteChildrenPosition = useRef(null);
    const remoteChildrenHeadAngle = useRef(null);
    const inputX = useRef(null);
    const inputY = useRef(null);
    const inputAngle = useRef(null);

    useEffect(() => {
        const circle = circleRef.current;
        if (!circle) return;

        if (id === "4" || id === "5") {
            storeUtils.emitForLinksOfJoint("4");
            storeUtils.emitForLinksOfJoint("5");
        }

        const handleMouseDown = (e) => {
            if (store.ui.linkPreview.line.active ||
                store.ui.linkPreview.polygon.active ||
                store.model.susp.fork.preview ||
                id === "4" ||
                e.button !== 0
            ) return;
            store.model.JOINT.store[id].referencePosition = { x: store.model.JOINT.store[id].x, y: store.model.JOINT.store[id].y };
            e.jointId = id;

            if (constraint) {
                e.constraint = {
                    y: constraint.y,
                    x: constraint.x
                };
            }
        }

        remoteChildrenJointType.current = (
            <>
                <div onClick={() => handleChangeType("REVOLUTE")} style={{ color: type === "REVOLUTE" ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-curve context-menu-icon"></span>Revolute</div>
                <div onClick={() => handleChangeType("STATIC")} style={{ color: type === "STATIC" ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-bullet context-menu-icon"></span>Static</div>
            </>
        )

        remoteChildrenPosition.current = (
            <>
                <div className="input-group">
                    <span className="context-menu-icon">𝑥</span>
                    <input ref={inputX} type="text" defaultValue={x.toFixed(1)} onInput={handleInput}/>
                </div>
                <div className="input-group">
                    <span className="context-menu-icon">𝑦</span>
                    <input ref={inputY} type="text" defaultValue={y.toFixed(1)} onInput={handleInput}/>
                </div>
                <button onClick={handleUpdatePosition}>Update</button>
            </>
        )

        remoteChildrenHeadAngle.current = (
            <>
                <div className="input-group">
                    <span className="context-menu-icon">°</span>
                    <input ref={inputAngle} type="text" defaultValue={store.model.susp.fork.angle?.toFixed(1)} onInput={handleInput}/>
                </div>
                <button onClick={handleUpdateHeadAngle}>Update</button>
            </>
        )

        circle.addEventListener("mousedown", handleMouseDown);
        return () => {
            circle.removeEventListener("mousedown", handleMouseDown);
        }
    }, [visible, x, y, constraint, type]);

    if (!store.model.JOINT.store[id] || !visible) return;
    if (store.model.JOINT.store[id].type === "STATIC" && analysisMode) return;

    const remoteChildren = (<>
        {!"2".includes(id) && <div onClick={handleCreateLink}><span className="fi fi-sr-circle-nodes context-menu-icon"></span>Create link</div>}
        {!"4,5".includes(id) && <div onMouseLeave={() => closeBreakout(store.ui.CONTEXTMENU.geometryBreakoutPosition)} onMouseEnter={(e) => openBreakout(e, store.ui.CONTEXTMENU.geometryBreakoutPosition, remoteChildrenPosition.current)}>
            <span className="fi fi-sr-square-crosshair context-menu-icon"></span>Position
            <ContextMenu contextMenu={store.ui.CONTEXTMENU.geometryBreakoutPosition}></ContextMenu>
        </div>}
        {!"2,4,5".includes(id) &&
            <div onMouseLeave={() => closeBreakout(store.ui.CONTEXTMENU.geometryBreakoutJointType)} onMouseEnter={(e) => openBreakout(e, store.ui.CONTEXTMENU.geometryBreakoutJointType, remoteChildrenJointType.current)}>
                <span className="fi fi-sr-transform context-menu-icon"></span>Joint type...
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.geometryBreakoutJointType}></ContextMenu>
            </div>}
        {!"2,3,4,5".includes(id) && <div onClick={handleAnchorJoint} style={{ color: anchored ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-anchor context-menu-icon"></span>Anchor</div>}
        {id === "4" && <div onMouseLeave={() => closeBreakout(store.ui.CONTEXTMENU.geometryBreakoutHeadAngle)} onMouseEnter={(e) => openBreakout(e, store.ui.CONTEXTMENU.geometryBreakoutHeadAngle, remoteChildrenHeadAngle.current)}>
            <span className="fi fi-sr-angle context-menu-icon flipped"></span>Head angle
            <ContextMenu contextMenu={store.ui.CONTEXTMENU.geometryBreakoutHeadAngle}></ContextMenu>
        </div>}
        {!"1,2,3,4,5".includes(id) && <div onClick={handleAssignUpperIdler} style={{ color: upperIdler ? style.css.color.orange : style.css.color.grey5 }}><span className="fi fi-sr-link-alt context-menu-icon"></span>Assign upper idler</div>}
        {!"1,2,3,4,5".includes(id) && <span></span>}
        {"2".includes(id) && <div onClick={handlePositionFork}><span className="fi fi-sr-waveform context-menu-icon"></span>Position fork</div>}
        {!"1,2,3,4,5".includes(id) && <div onClick={handlePositionShock}><span className="fi fi-sr-waveform context-menu-icon"></span>Position shock</div>}
        {!"1,2,3,4,5".includes(id) && <span></span>}
        {!"1,2,3,4,5".includes(id) && <div style={{ color: style.css.color.red }} onClick={handleDeleteJoint}><span className="fi fi-sr-trash-xmark context-menu-icon"></span>Delete joint</div>}
    </>)

    return (
        <g>
            {/* Joint circle */}
            <circle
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

                ref={circleRef}
                cx={x}
                cy={y}
                r={r * scale}
                fill={style.css.color.grey2}
                stroke={id === "2" ? "rgb(64, 250, 79)" : id === "4" || shockJoint ? "yellow" : "white"}
                strokeWidth={STROKE_SIZE * scale}
                pointerEvents= {store.flags.geometryLayer.analysisMode ? "none" : "all"}
                cursor={(!store.ui.linkPreview.line.active || !store.ui.linkPreview.polygon.active && "2" !== id) || "2" !== id ? "pointer" : "default"}
                onMouseEnter={() => { setJointHovered(true); store.ui.linkPreview.line.end.jointId = "2" !== id ? id : null; store.ui.linkPreview.polygon.jointId = "2" !== id ? id : null; store.model.JOINT.jointHovered = true; }}
                onMouseLeave={() => { setJointHovered(false); store.ui.linkPreview.line.end.jointId = null; store.ui.linkPreview.polygon.jointId = null; store.model.JOINT.jointHovered = false; }}
            />

            {id === store.model.JOINT.selectedJointId && <circle
                cx={x}
                cy={y}
                r={r * 2 * scale}
                fill="none"
                strokeWidth={STROKE_SIZE * scale}
                stroke={style.css.color.orange}
            />}

            {/* Centered pivot icon */}
            <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={LINK_WIDTH / 4 * scale}
                pointerEvents="none"
                fill={id === "2" ? "rgb(64, 250, 79)" : id === "4" || shockJoint ? "yellow" : "white"}
                style={{ paintOrder: "stroke fill" }}
                dy={LINK_WIDTH / 33 * scale}
                strokeLinejoin="round"
            >
                {!analysisMode && `${store.model.JOINT.store[id].type[0]}`}
            </text>

            {/* Top label */}
            {!analysisMode &&
            <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={LINK_WIDTH / 2 * scale}
                pointerEvents="none"
                fill={style.css.color.grey5}
                stroke={style.css.color.grey2}
                strokeWidth={STROKE_SIZE * 2 * scale}
                style={{ paintOrder: "stroke fill" }}
                dy={-LINK_WIDTH / 6 * scale}
                strokeLinejoin="round"
            >
                {storeUtils.jointIsShared(id) ? null : <tspan>•</tspan>}
            </text>}

            {/* Bottom label 8 */}
            {!analysisMode && <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={LINK_WIDTH / 3 * scale}
                pointerEvents="none"
                fill={style.css.color.grey5}
                stroke={style.css.color.grey2}
                strokeWidth={STROKE_SIZE * 2 * scale}
                style={{ paintOrder: "stroke fill" }}
                dy={LINK_WIDTH / 2.5 * scale}
                strokeLinejoin="round"
            >
                <tspan>
                    {id === "1" ? " ◎ " : ""}
                </tspan>
                <tspan>
                    {id === "2" || id === "3" ? "⬡" : ""}
                </tspan>
                <tspan>
                    {anchored ? " ⚓︎ " : ""}
                </tspan>
                <tspan>
                    {upperIdler ? " ◉ " : ""}
                </tspan>
            </text>}

        </g>
    );
};

export default Joint;