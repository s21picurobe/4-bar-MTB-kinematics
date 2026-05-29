import { useRef, useEffect, useLayoutEffect } from "react";
import { store } from "../../engine/store";
import { events } from "../../engine/events";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";
import ContextMenuGroup from "../ContextMenus/ContextMenuGroup";

export function useCanvas(BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale")), X = Number(preferences.getLocalStorage("view_base-scale")) / 2) {
    const svgRef = useRef(null);
    const canvasRef = useRef(null);

    const isPanning = useRef(false);
    const lastMouse = useRef({ x: 0, y: 0 });

    //joint move
    const jointToMove = useRef(null);
    const shockJointsToMove = useRef(null);

    const updateViewbox = () => {
        const svg = svgRef.current;
        const canvas = canvasRef.current;
        if (!svg || !canvas) return;

        const rect = canvas.getBoundingClientRect();

        const scale = store.canvas.scale;
        const vw = BASE_SCALE * scale;
        const vh = vw * (rect.height / rect.width);

        const offsetX = store.canvas.offset.x;
        const offsetY = store.canvas.offset.y;

        const x = offsetX - X * scale;
        const y = offsetY - vh / 2;

        svg.setAttribute("viewBox", `${x} ${y} ${vw} ${vh}`);
        store.canvas.viewBox = `${x} ${y} ${vw} ${vh}`;
    };

    // initial
    useLayoutEffect(() => {
        const canvas = canvasRef.current;
        const svg = svgRef.current;
        if (!canvas || !svg) return;

        const rect = canvas.getBoundingClientRect();

        store.canvas.width = rect.width;
        store.canvas.height = rect.height;
        store.canvas.scale = 1;
        store.canvas.offset.x = 0;
        store.canvas.offset.y = -500;

        const vw = BASE_SCALE;
        const vh = vw * (rect.height / rect.width);

        const x = X;
        const y = vh / 2;

        svg.setAttribute("viewBox", `${x} ${y} ${vw} ${vh}`);
        store.canvas.viewBox = `${x} ${y} ${vw} ${vh}`;

        updateViewbox();
        events.emit("Canvas");
    }, []);

    useEffect(() => {
        const unsub = events.subscribe("Canvas", updateViewbox);
        return unsub;
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        const svg = svgRef.current;
        if (!canvas || !svg) return;

        const handleWindowMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();

            store.mouse.window.x = e.clientX;
            store.mouse.window.y = e.clientY;

            const inside =
                e.clientX >= rect.left &&
                e.clientX <= rect.right &&
                e.clientY >= rect.top &&
                e.clientY <= rect.bottom;

            store.mouse.onCanvas = inside;

            if (inside) {
                const pt = svg.createSVGPoint();
                pt.x = e.clientX;
                pt.y = e.clientY;

                const ctm = svg.getScreenCTM();
                if (ctm) {
                    const world = pt.matrixTransform(ctm.inverse());
                    store.mouse.canvas.x = world.x;
                    store.mouse.canvas.y = world.y;
                }
            }

            if (store.ui.linkPreview.polygon.active) {
                events.emit(`Link${store.ui.linkPreview.polygon.linkId}`);
            }

            if (store.model.susp.fork.preview) {
                events.emit("Fork");
            }

            if (store.model.susp.shock.preview) {
                events.emit("Shock");
            }

            events.emit("LinkPreview");
            events.emit("AddJointPreview");
            events.emit("SuspensionPreview");
            events.emit("Output");
        };

        const handleMouseDown = (e) => {

            if (!store.model.JOINT.onEdit) e.preventDefault();
            if (e.button === 1) {
                isPanning.current = true;
                lastMouse.current = { x: e.clientX, y: e.clientY };
            }
            if (e.jointId) {
                jointToMove.current = { id: e.jointId, constraint: e.constraint };
            }
            if (e.jointIds) {
                shockJointsToMove.current = { jointIds: e.jointIds, mouseDelta: e.mouseDelta };
            }
        };

        const handleMouseUp = () => {
            isPanning.current = false;
            if (jointToMove) jointToMove.current = null;
            if (store.model.susp.fork.axle.referenceX !== store.model.susp.fork.axle.x) {
                store.model.susp.fork.axle.referenceX = store.model.susp.fork.axle.x;
            }
            if (store.model.susp.fork.crown.referenceX !== store.model.susp.fork.crown.x) {
                store.model.susp.fork.crown.referenceX = store.model.susp.fork.crown.x;
            }
            if (store.model.susp.fork.base.referenceX !== store.model.susp.fork.base.x) {
                store.model.susp.fork.base.referenceX = store.model.susp.fork.base.x;
            }
            if (store.model.JOINT.store["4"].referencePosition) {
                if (store.model.JOINT.store["4"].x !== store.model.JOINT.store["4"].referencePosition.x) {
                    store.model.JOINT.store["4"].referencePosition.x = store.model.JOINT.store["4"].x;
                }
            }
            if (store.model.JOINT.store["5"].referencePosition) {
                if (store.model.JOINT.store["5"].x !== store.model.JOINT.store["5"].referencePosition.x) {
                    store.model.JOINT.store["5"].referencePosition.x = store.model.JOINT.store["5"].x;
                }
            }
            if (shockJointsToMove) shockJointsToMove.current = null;
        };

        const handlePanMove = (e) => {
            if (!isPanning.current) return;

            const dx = e.clientX - lastMouse.current.x;
            const dy = e.clientY - lastMouse.current.y;
            lastMouse.current = { x: e.clientX, y: e.clientY };

            const rect = canvas.getBoundingClientRect();
            const vw = BASE_SCALE * store.canvas.scale;
            const vh = vw * (rect.height / rect.width);

            const worldDX = dx * (vw / rect.width);
            const worldDY = dy * (vh / rect.height);

            store.canvas.offset.x -= worldDX;
            store.canvas.offset.y -= worldDY;

            events.emit("Canvas");
        };

        const handleZoom = (e) => {
            e.preventDefault();

            if (store.mouse.obscured) return;

            const pt = svg.createSVGPoint();
            pt.x = e.clientX;
            pt.y = e.clientY;

            const ctm = svg.getScreenCTM();
            if (!ctm) return;

            const worldBefore = pt.matrixTransform(ctm.inverse());

            const zoomSpeed = 0.0015;
            const zoomFactor = 1 + e.deltaY * zoomSpeed;

            const oldScale = store.canvas.scale;
            const newScale = Math.max(0.001, Math.min(oldScale * zoomFactor, 5));
            if (newScale === oldScale) return;

            const rect = canvas.getBoundingClientRect();
            const newWidth = BASE_SCALE * newScale;
            const newHeight = newWidth * (rect.height / rect.width);

            const oldWidth = BASE_SCALE * oldScale;
            const oldHeight = oldWidth * (rect.height / rect.width);

            const offsetX = store.canvas.offset.x;
            const offsetY = store.canvas.offset.y;

            const ratioX = (worldBefore.x - (offsetX - oldWidth / 2)) / oldWidth;
            const ratioY = (worldBefore.y - (offsetY - oldHeight / 2)) / oldHeight;

            store.canvas.scale = newScale;

            store.canvas.offset.x = worldBefore.x - ratioX * newWidth + newWidth / 2;

            store.canvas.offset.y = worldBefore.y - ratioY * newHeight + newHeight / 2;

            if (store.ui.CONTEXTMENU.canvas.active) store.ui.CONTEXTMENU.canvas.reset();
            if (store.ui.CONTEXTMENU.geometry.active) store.ui.CONTEXTMENU.geometry.reset();
            events.emit("Canvas");
            events.emit("LinkGroup");
            events.emit("JointGroup");
        };

        const handleClick = (e) => {
            if (store.ui.linkPreview.line.active) {
                const x0 = store.ui.linkPreview.line.start.x;
                const y0 = store.ui.linkPreview.line.start.y;
                let joint0Id = store.ui.linkPreview.line.start.jointId;
                const x1 = store.ui.linkPreview.line.end.x;
                const y1 = store.ui.linkPreview.line.end.y;
                let joint1Id = store.ui.linkPreview.line.end.jointId;
                if (!joint0Id) {
                    joint0Id = storeUtils.createJoint(x0, y0, "STATIC");
                }
                if (!joint1Id) {
                    joint1Id = storeUtils.createJoint(x1, y1, "STATIC");
                }

                storeUtils.createLink(joint0Id, joint1Id);
                events.emit(`Joint${joint0Id}`);
                events.emit(`Joint${joint1Id}`);

                store.ui.linkPreview.line.reset();

                events.emit("LinkGroup");
                events.emit("JointGroup");
                events.emit("LinkPreview");
                events.emit("Output");
            }

            if (store.ui.linkPreview.polygon.active) {
                const x = store.mouse.canvas.x;
                const y = store.mouse.canvas.y;
                let jointId = store.ui.linkPreview.line.end.jointId;
                if (!jointId) {
                    jointId = storeUtils.createJoint(x, y, "STATIC");
                }
                const linkId = store.ui.linkPreview.polygon.linkId;
                storeUtils.addJointToLink(linkId, jointId);
                store.ui.linkPreview.polygon.reset();
                events.emit("JointGroup");
                events.emit(`Link${linkId}`);
            }

            if (store.model.susp.fork.preview) {
                const FORK = store.model.susp.fork;
                if (!FORK.crown.x || !FORK.base.x || !FORK.axle.x || !FORK.unitVector) return;
                store.model.JOINT.store["4"].x = store.model.susp.fork.crown.x;
                store.model.JOINT.store["4"].y = store.model.susp.fork.crown.y;
                store.model.JOINT.store["4"].visible = true;
                store.model.JOINT.store["4"].referencePosition = {
                    x: store.model.susp.fork.crown.x,
                    y: store.model.susp.fork.crown.y
                };

                const unitVector = store.model.susp.fork.unitVector;
                const HTL = store.model.geo.HTL ? store.model.geo.HTL : 100;
                store.model.JOINT.store["5"].x = store.model.susp.fork.crown.x - HTL * unitVector.x;
                store.model.JOINT.store["5"].y = store.model.susp.fork.crown.y - HTL * unitVector.y;
                store.model.JOINT.store["5"].visible = true;
                store.model.JOINT.store["5"].referencePosition = {
                    x: store.model.susp.fork.crown.x - 100 * unitVector.x,
                    y: store.model.susp.fork.crown.y - 100 * unitVector.y
                };

                store.model.LINK.store["1"].visible = true;

                store.model.susp.fork.preview = false;
                events.emit("Fork");
                events.emit("Joint4");
                events.emit("Joint5");
                storeUtils.emitForLinksOfJoint("4");
                storeUtils.emitForLinksOfJoint("5");
            }

            if (store.model.susp.shock.preview) {
                const SHOCK = store.model.susp.shock;
                SHOCK.preview = false;
                if (!SHOCK.start.jointId) {
                    SHOCK.start.jointId = storeUtils.createJoint(SHOCK.start.x, SHOCK.start.y, "REVOLUTE");
                } else {
                    store.model.JOINT.store[SHOCK.start.jointId].type = "REVOLUTE";
                }
                if (!SHOCK.end.jointId) {
                    SHOCK.end.jointId = storeUtils.createJoint(SHOCK.end.x, SHOCK.end.y, "REVOLUTE");
                } else {
                    store.model.JOINT.store[SHOCK.end.jointId].type = "REVOLUTE";
                }
                store.model.JOINT.store[SHOCK.start.jointId].constraint = SHOCK.startConstraint;
                store.model.JOINT.store[SHOCK.end.jointId].constraint = SHOCK.endConstraint;

                events.emit(`Joint${SHOCK.start.jointId}`);
                events.emit(`Joint${SHOCK.end.jointId}`);
                storeUtils.emitForLinksOfJoint(SHOCK.end.startId);
                storeUtils.emitForLinksOfJoint(SHOCK.end.jointId);
                storeUtils.emitForLinksOfJoint(SHOCK.start.startId);
                storeUtils.emitForLinksOfJoint(SHOCK.start.jointId);
                events.emit("JointGroup");
                events.emit("Shock");
            }

        };

        const handleJointMove = () => {
            if (store.ui.linkPreview.line.active || store.ui.linkPreview.polygon.active) return;
            const joint = jointToMove.current;
            if (!joint) return;
            store.model.JOINT.store[joint.id].x = joint.constraint?.x ? joint.constraint.x(store.mouse.canvas.x, store.mouse.canvas.y) : store.mouse.canvas.x;
            store.model.JOINT.store[joint.id].y = joint.constraint?.y ? joint.constraint.y(store.mouse.canvas.x, store.mouse.canvas.y) : store.mouse.canvas.y;
            store.model.JOINT.store[joint.id].constraint?.after();
            events.emit(`Joint${jointToMove.current.id}`);
            if (jointToMove.current.id === "2" || jointToMove.current.id === "3") events.emit("Wheels");
            if (jointToMove.current.id === "1" || jointToMove.current.id === "3" || store.model.dtrain.idler.upper.jointId === jointToMove.current.id) {events.emit("Drivetrain"); events.emit("CenterOfMass");}
            if (jointToMove.current.id === "5") {
                const bottom = store.model.JOINT.store["4"];
                const top = store.model.JOINT.store["5"];
                const dx = bottom.x - top.x;
                const dy = bottom.y - top.y;
                store.model.geo.HTL = Math.hypot(dx, dy);
            }
            if (jointToMove.current.id === store.model.susp.shock.start.jointId || jointToMove.current.id === store.model.susp.shock.end.jointId) {
                events.emit("Shock");
            }
            //if (storeUtils.jointInHeadtube(jointToMove.current)) storeUtils.updateHeadtubeAngle();
            //if (storeUtils.jointInSeattube(jointToMove.current)) storeUtils.updateSeattubeAngle();
            storeUtils.emitForLinksOfJoint(joint.id);
        };

        const handleShockMove = (e) => {
            if (!shockJointsToMove.current) return;
            const startJoint = store.model.JOINT.store[shockJointsToMove.current.jointIds[0]];
            const endJoint = store.model.JOINT.store[shockJointsToMove.current.jointIds[1]];
            const mouseDelta = shockJointsToMove.current.mouseDelta;
            if (startJoint && endJoint) {
                const initialStart = { x: startJoint.x, y: startJoint.y };
                startJoint.x = store.mouse.canvas.x - mouseDelta.x;
                startJoint.y = store.mouse.canvas.y - mouseDelta.y;
                const delta = { x: initialStart.x - startJoint.x, y: initialStart.y - startJoint.y };
                endJoint.x -= delta.x;
                endJoint.y -= delta.y;
                events.emit(`Joint${shockJointsToMove.current.jointIds[0]}`);
                events.emit(`Joint${shockJointsToMove.current.jointIds[1]}`);
                storeUtils.emitForLinksOfJoint(shockJointsToMove.current.jointIds[0]);
                storeUtils.emitForLinksOfJoint(shockJointsToMove.current.jointIds[1]);
                events.emit("Shock");
                events.emit("Drivetrain");
            }
        };

        const observer = new ResizeObserver(() => {
            const rect = canvas.getBoundingClientRect();
            store.canvas.width = rect.width;
            store.canvas.height = rect.height;
            events.emit("Canvas");
            events.emit("LinkGroup");
            events.emit("JointGroup");
            events.emit("ContextMenu");
            events.emit("Fork");
            events.emit("Shock");
            events.emit("Drivetrain");
            events.emit("Wheels");
        });

        observer.observe(canvas);

        window.addEventListener("mousemove", handleWindowMouseMove);
        canvas.addEventListener("mousemove", handlePanMove);
        canvas.addEventListener("mousedown", handleMouseDown, { passive: false });
        canvas.addEventListener("mousemove", handleJointMove);
        canvas.addEventListener("mousemove", handleShockMove);
        canvas.addEventListener("wheel", handleZoom, { passive: false });
        window.addEventListener("mouseup", handleMouseUp);
        //canvas.addEventListener("contextmenu", handleContextMenu);
        canvas.addEventListener("click", handleClick);

        return () => {
            window.removeEventListener("mousemove", handleWindowMouseMove);
            canvas.removeEventListener("mousemove", handlePanMove);
            canvas.removeEventListener("mousedown", handleMouseDown);
            canvas.removeEventListener("mousemove", handleJointMove);
            canvas.removeEventListener("mousemove", handleShockMove);
            canvas.removeEventListener("wheel", handleZoom);
            window.removeEventListener("mouseup", handleMouseUp);
            //canvas.removeEventListener("contextmenu", handleContextMenu);
            canvas.removeEventListener("click", handleClick);
            observer.disconnect();
        };
    }, []);

    return { svgRef, canvasRef };
}