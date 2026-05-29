// kinematicUtils.js
import { store } from "./store";
import { storeUtils } from "./storeUtils";
import { events } from "./events";
import { mathUtils } from "./mathUtils";

export const kinematicUtils = {

    emit: true,

    solve(_emit) {
        this.emit = _emit;
        const LINKS = store.model.LINK.store;
        const JOINTS = store.model.JOINT.store;
        const SHOCK = store.model.susp.shock;
        const OUTPUT = store.output;

        const suspensionLinks = storeUtils.getSuspensionLinks();
        if (!(suspensionLinks.length === 3 || suspensionLinks.length === 1)) throw new Error("KINEMATIC_ERROR: Supports linkagages with 1 or 3 suspension links.");
        if (suspensionLinks.length === 1) {
            //singlepivot
            const eyelet0 = JOINTS[SHOCK.start.jointId];
            const eyelet1 = JOINTS[SHOCK.end.jointId];
            let l0 = null;
            let l1 = null;

            if (eyelet0.anchored) {
                l0 = {
                    cx: eyelet0.x,
                    cy: eyelet0.y,
                    tx: eyelet0.x,
                    ty: eyelet0.y,
                    type: "point"
                }
            } else {
                const linkIds = storeUtils.getSuspensionLinksOfJoint(SHOCK.start.jointId);
                if (linkIds.length != 1) throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");
                const anchorIds = storeUtils.getAnchoredJointsOfLink(linkIds[0]);
                const rotationalIds = storeUtils.getRevoluteJointsOfLink(linkIds[0]);
                if (rotationalIds.length !== 2) throw new Error("KINEMATIC_ERROR: Single-link suspension link must have 2 revolute joints.");
                l0 = {
                    cx: JOINTS[anchorIds[0]].x,
                    cy: JOINTS[anchorIds[0]].y,
                    tx: eyelet0.x,
                    ty: eyelet0.y,
                    type: "swingarm",
                    linkId: linkIds[0]
                }
            }

            if (eyelet1.anchored) {
                l1 = {
                    cx: eyelet1.x,
                    cy: eyelet1.y,
                    tx: eyelet1.x,
                    ty: eyelet1.y,
                    type: "point"
                }
            } else {
                const linkIds = storeUtils.getSuspensionLinksOfJoint(SHOCK.end.jointId);
                if (linkIds.length != 1) { throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.") };
                const anchorIds = storeUtils.getAnchoredJointsOfLink(linkIds[0]);
                const rotationalIds = storeUtils.getRevoluteJointsOfLink(linkIds[0]);
                console.log(rotationalIds);
                if (rotationalIds.length) throw new Error("KINEMATIC_ERROR: Single-link suspension link must have 2 revolute joints.");
                l1 = {
                    cx: JOINTS[anchorIds[0]].x,
                    cy: JOINTS[anchorIds[0]].y,
                    tx: eyelet1.x,
                    ty: eyelet1.y,
                    type: "swingarm",
                    linkId: linkIds[0]
                }
            }
            if (l0.type === l1.type) { throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.") }
            const rotations = this.solveLinkRotations(l0, l1, SHOCK.ETE);
            console.log('angle0_delta:', rotations?.angle0_delta, 'angle1_delta:', rotations?.angle1_delta, 'ETE:', SHOCK.ETE);
            eyelet0.x = rotations.S0.x;
            eyelet0.y = rotations.S0.y;
            eyelet1.x = rotations.S1.x;
            eyelet1.y = rotations.S1.y;

            const swingarm = l0.type === "swingarm" ? l0 : l1;
            const swingarmEyelet = l0.type === "swingarm" ? eyelet0 : eyelet1;
            const angle = l0.type === "swingarm" ? rotations.angle0_delta : rotations.angle1_delta;

            //rotate static joints of link
            this.rotateStaticJointsOfLink(swingarm.linkId, { x: swingarm.cx, y: swingarm.cy }, { x: swingarm.tx, y: swingarm.ty }, { x: swingarm.cx, y: swingarm.cy }, swingarmEyelet);
            store.modelType = "ETE";
        } else
            if (suspensionLinks.length === 3) {
                //4bar
                const eyelet0 = JOINTS[SHOCK.start.jointId];
                const eyelet1 = JOINTS[SHOCK.end.jointId];
                let l0 = null;
                let l1 = null;

                if (eyelet0.anchored && eyelet1.anchored) return;

                //eyelet0
                if (eyelet0.anchored) {
                    l0 = {
                        cx: eyelet0.x,
                        cy: eyelet0.y,
                        tx: eyelet0.x,
                        ty: eyelet0.y,
                        type: "point"
                    }
                } else {
                    const linkIds = storeUtils.getLinksOfJoint(SHOCK.start.jointId);
                    const anchorIds = storeUtils.getAnchoredJointsOfLink(linkIds[0]);
                    if (anchorIds.length === 1 && linkIds.length === 1) {
                        const link = LINKS[linkIds[0]];
                        l0 = {
                            cx: JOINTS[anchorIds[0]].x,
                            cy: JOINTS[anchorIds[0]].y,
                            tx: eyelet0.x,
                            ty: eyelet0.y,
                            type: "rocker",
                            linkId: linkIds[0]
                        }
                    } else
                        if (linkIds.length === 1 || linkIds.length === 2) {
                            const link = LINKS[linkIds[0]];
                            l0 = {
                                cx: null,
                                cy: null,
                                tx: eyelet0.x,
                                ty: eyelet0.y,
                                type: "floating"
                            }
                        } else {
                            throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");
                        }

                }

                //eyelet1
                if (eyelet1.anchored) {
                    l1 = {
                        cx: eyelet1.x,
                        cy: eyelet1.y,
                        tx: eyelet1.x,
                        ty: eyelet1.y,
                        type: "point"
                    }
                } else {
                    const linkIds = storeUtils.getLinksOfJoint(SHOCK.end.jointId);
                    const anchorIds = storeUtils.getAnchoredJointsOfLink(linkIds[0]);
                    if (anchorIds.length === 1 && linkIds.length === 1) {
                        const link = LINKS[linkIds[0]];
                        l1 = {
                            cx: JOINTS[anchorIds[0]].x,
                            cy: JOINTS[anchorIds[0]].y,
                            tx: eyelet1.x,
                            ty: eyelet1.y,
                            type: "rocker",
                            linkId: linkIds[0]
                        }
                    } else
                        if (linkIds.length === 1 || linkIds.length === 2) {
                            const link = LINKS[linkIds[0]];
                            if (link.jointIds.length !== 3) { throw new Error("KINEMATIC_ERROR: Misconstrained suspension link/s.") };
                            l1 = {
                                cx: null,
                                cy: null,
                                tx: eyelet1.x,
                                ty: eyelet1.y,
                                type: "floating"
                            }
                        } else {
                            throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");
                        }

                }

                if (!l0) throw new Error("KINEMATIC_ERROR: Misconstrained shock start joint.");
                if (!l1) throw new Error("KINEMATIC_ERROR: Misconstrained shock end joint.");
                if (l0.type === l1.type && l0.type !== "rocker") throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");
                if (l0.type === "rocker" && l1.type === "floating") throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");
                if (l0.type === "floating" && l1.type === "rocker") throw new Error("KINEMATIC_ERROR: Misconstrained shock joint/s.");

                // point <-> rocker case 
                if ((l0.type === "rocker" && l1.type === "point") || (l0.type === "point" && l1.type === "rocker")) {
                    const _l0 = l0.type === "rocker" ? l0 : l1;
                    const _l1 = l1.type === "point" ? l1 : l0;
                    const shockJointId = l0.type === "rocker" ? SHOCK.start.jointId : SHOCK.end.jointId;
                    if (!this.isValidRocker(_l0.linkId)) throw new Error("KINEMATIC_ERROR: Invalid rocker arm/s.");
                    const rockerRotation = this.solveLinkRotations(_l0, _l1, SHOCK.ETE);
                    const dependantRockerJointId = this.getDependantRockerJoint(_l0.linkId);
                    const dependantRockerJoint = JOINTS[dependantRockerJointId];
                    const rotationCenter = { x: _l0.cx, y: _l0.cy };
                    if (!rockerRotation) throw new Error("KINEMATIC_ERROR: Invalid shock ETE.");
                    const newShockStartPoint = this.rotatePointAround(rotationCenter, { x: _l0.tx, y: _l0.ty }, rockerRotation.angle0_delta);
                    const newDependantRockerJoint = this.rotatePointAround(rotationCenter, { x: dependantRockerJoint.x, y: dependantRockerJoint.y }, rockerRotation.angle0_delta);

                    const { lId: secondDependantLinkId, jId: secondDependantJointId } = this.getSecondDependant(dependantRockerJointId);
                    const secondDependantJoint = JOINTS[secondDependantJointId];
                    const { lId: thirdDependantLinkId, jId: thirdDependantJointId } = this.getThirdDependant(secondDependantJointId);
                    const thirdDependantJoint = JOINTS[thirdDependantJointId];

                    const c0x = newDependantRockerJoint.x;
                    const c0y = newDependantRockerJoint.y;
                    const r0 = Math.hypot(dependantRockerJoint.x - secondDependantJoint.x, dependantRockerJoint.y - secondDependantJoint.y);

                    const c1x = thirdDependantJoint.x;
                    const c1y = thirdDependantJoint.y;
                    const r1 = Math.hypot(thirdDependantJoint.x - secondDependantJoint.x, thirdDependantJoint.y - secondDependantJoint.y);

                    const hintX = secondDependantJoint.x;
                    const hintY = secondDependantJoint.y;

                    const newSecondDependant = this.circleIntersect(c0x, c0y, r0, c1x, c1y, r1, hintX, hintY);

                    this.rotateStaticJointsOfLink(
                        _l0.linkId,
                        { x: l0.cx, y: l0.cy }, //A0
                        { x: JOINTS[shockJointId].x, y: JOINTS[shockJointId].y }, //B0
                        { x: l0.cx, y: l0.cy }, //A0
                        { x: newShockStartPoint.x, y: newShockStartPoint.y }, //B0
                    )

                    this.rotateStaticJointsOfLink(
                        secondDependantLinkId,
                        { x: dependantRockerJoint.x, y: dependantRockerJoint.y }, //A0
                        { x: secondDependantJoint.x, y: secondDependantJoint.y }, //B0
                        { x: newDependantRockerJoint.x, y: newDependantRockerJoint.y }, //A0
                        newSecondDependant, //B0
                    )
                    this.rotateStaticJointsOfLink(
                        thirdDependantLinkId,
                        { x: thirdDependantJoint.x, y: thirdDependantJoint.y }, //A0
                        { x: secondDependantJoint.x, y: secondDependantJoint.y }, //B0
                        { x: thirdDependantJoint.x, y: thirdDependantJoint.y }, //A0
                        newSecondDependant, //B0
                    )

                    JOINTS[shockJointId].x = newShockStartPoint.x;
                    JOINTS[shockJointId].y = newShockStartPoint.y;
                    dependantRockerJoint.x = newDependantRockerJoint.x;
                    dependantRockerJoint.y = newDependantRockerJoint.y;
                    secondDependantJoint.x = newSecondDependant.x;
                    secondDependantJoint.y = newSecondDependant.y;

                    storeUtils.emitForLinksOfJoint(shockJointId);
                    storeUtils.emitForLinksOfJoint(dependantRockerJointId);
                    storeUtils.emitForLinksOfJoint(secondDependantJoint);
                    store.modelType = "ETE";
                };

                // rocker <-> rocker case
                if ((l0.type === "rocker" && l1.type === "rocker")) {
                    const d0_id = this.getDependantRockerJoint(l0.linkId);
                    const d1_id = this.getDependantRockerJoint(l1.linkId);
                    const d0 = { x: JOINTS[d0_id].x, y: JOINTS[d0_id].y };
                    const d1 = { x: JOINTS[d1_id].x, y: JOINTS[d1_id].y };

                    let recalculated = false;
                    let result = this.searchAngleRockerRocker(l0, l1, SHOCK.ETE, 0.01);
                    if (!result) result = this.searchAngleRockerRocker(l1, l0, SHOCK.ETE, 0.01); recalculated = true;
                    if (!result) throw new Error("KINEMATIC_ERROR: Invalid shock ETE");

                    JOINTS[SHOCK.start.jointId].x = !recalculated ? result.t1.x : result.t0.x;
                    JOINTS[SHOCK.start.jointId].y = !recalculated ? result.t1.y : result.t0.y;
                    JOINTS[SHOCK.end.jointId].x = !recalculated ? result.t0.x : result.t1.x;
                    JOINTS[SHOCK.end.jointId].y = !recalculated ? result.t0.y : result.t1.y;
                    JOINTS[result.d0.id].x = result.d0.point.x;
                    JOINTS[result.d0.id].y = result.d0.point.y;
                    JOINTS[result.d1.id].x = result.d1.point.x;
                    JOINTS[result.d1.id].y = result.d1.point.y;

                    this.rotateStaticJointsOfLink(
                        l0.linkId,
                        { x: d0.x, y: d0.y }, //A0
                        { x: l0.cx, y: l0.cy }, //B0
                        { x: result.d0.point.x, y: result.d0.point.y }, //A1
                        { x: l0.cx, y: l0.cy }, //B1
                    )
                    this.rotateStaticJointsOfLink(
                        l1.linkId,
                        { x: d1.x, y: d1.y }, //A0
                        { x: l1.cx, y: l1.cy }, //B0
                        { x: result.d1.point.x, y: result.d1.point.y }, //A1
                        { x: l1.cx, y: l1.cy }, //B1
                    )

                    const secondDependant = this.getSecondDependant(d0_id);
                    this.rotateStaticJointsOfLink(
                        secondDependant.lId,
                        { x: d1.x, y: d1.y }, //A0
                        { x: d0.x, y: d0.y }, //B0
                        { x: result.d1.point.x, y: result.d1.point.y }, //A1
                        { x: result.d0.point.x, y: result.d0.point.y }, //B1
                    )
                    store.modelType = "ANGLE";
                };
                // rocker <-> floating case
                if ((l0.type === "point" && l1.type === "floating") || (l0.type === "floating" && l1.type === "point")) {
                    const floaterLinkIds = this.getFloaterLinkIds();
                    const swingarmLinkIds = this.getSwingarmsLinkIds();
                    if (floaterLinkIds.length !== 1) throw new Error("KINEMATIC_ERROR: Misconstrained suspension link/s.");
                    if (swingarmLinkIds.length !== 2) throw new Error("KINEMATIC_ERROR: Misconstrained suspension link/s.");

                    const result = this.searchAngleFloater(
                        swingarmLinkIds[0], floaterLinkIds[0], swingarmLinkIds[1], SHOCK.ETE, 0.01
                    );
                    if (!result) throw new Error("KINEMATIC_ERROR: Invalid shock ETE.");
                    if (result) {
                        //move revolute joints
                        JOINTS[result.points.a.id].x = result.points.a.value.x;
                        JOINTS[result.points.a.id].y = result.points.a.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.a.id}`);
                        JOINTS[result.points.b.id].x = result.points.b.value.x;
                        JOINTS[result.points.b.id].y = result.points.b.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.b.id}`);
                        JOINTS[result.points.c.id].x = result.points.c.value.x;
                        JOINTS[result.points.c.id].y = result.points.c.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.c.id}`);
                        JOINTS[result.points.d.id].x = result.points.d.value.x;
                        JOINTS[result.points.d.id].y = result.points.d.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.d.id}`);
                        JOINTS[result.points.sF.id].x = result.points.sF.value.x;
                        JOINTS[result.points.sF.id].y = result.points.sF.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.sF.id}`);
                        JOINTS[result.points.sA.id].x = result.points.sA.value.x;
                        JOINTS[result.points.sA.id].y = result.points.sA.value.y;
                        //if (this.emit) events.emit(`Joint${result.points.sA.id}`);

                        //move static joints
                        this.rotateStaticJointsOfLink(floaterLinkIds[0],
                            { x: result.points.b.before.x, y: result.points.b.before.y },
                            { x: result.points.c.before.x, y: result.points.c.before.y },
                            { x: result.points.b.value.x, y: result.points.b.value.y },
                            { x: result.points.c.value.x, y: result.points.c.value.y });
                        this.rotateStaticJointsOfLink(swingarmLinkIds[0],
                            { x: result.points.a.before.x, y: result.points.a.before.y },
                            { x: result.points.b.before.x, y: result.points.b.before.y },
                            { x: result.points.a.value.x, y: result.points.a.value.y },
                            { x: result.points.b.value.x, y: result.points.b.value.y });
                        this.rotateStaticJointsOfLink(swingarmLinkIds[1],
                            { x: result.points.c.before.x, y: result.points.c.before.y },
                            { x: result.points.d.before.x, y: result.points.d.before.y },
                            { x: result.points.c.value.x, y: result.points.c.value.y },
                            { x: result.points.d.value.x, y: result.points.d.value.y });
                    } else {
                        throw new Error("KINEMATIC_ERROR: Invalid shock ETE.");
                    }
                    store.modelType = "ANGLE";
                };
            } else {
                //cant solve
                throw new Error("KINEMATIC_ERROR: Unspecified error.");
            }
    },

    circleIntersect(ax, ay, ar, bx, by, br, hintX, hintY) {
        const dx = bx - ax;
        const dy = by - ay;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d > ar + br || d < Math.abs(ar - br) || d < 1e-9) return null;

        const a = (ar * ar - br * br + d * d) / (2 * d);
        const h2 = ar * ar - a * a;

        if (h2 < 0) return null;
        const h = Math.sqrt(h2);

        const mx = ax + (a / d) * dx;
        const my = ay + (a / d) * dy;

        const p1 = { x: mx + (h / d) * dy, y: my - (h / d) * dx };
        const p2 = { x: mx - (h / d) * dy, y: my + (h / d) * dx };

        const d1 = (p1.x - hintX) ** 2 + (p1.y - hintY) ** 2;
        const d2 = (p2.x - hintX) ** 2 + (p2.y - hintY) ** 2;

        return d1 < d2 ? p1 : p2;
    },

    solveLinkRotations(l0, l1, ete1) {
        const r0 = Math.hypot(l0.tx - l0.cx, l0.ty - l0.cy);
        const r1 = Math.hypot(l1.tx - l1.cx, l1.ty - l1.cy);

        const S0_old = { x: l0.tx, y: l0.ty };
        const S1_old = { x: l1.tx, y: l1.ty };

        const P0 = { x: l0.cx, y: l0.cy };
        const P1 = { x: l1.cx, y: l1.cy };

        // old angles (for rotation delta)
        const angle0_old = Math.atan2(S0_old.y - P0.y, S0_old.x - P0.x);
        const angle1_old = Math.atan2(S1_old.y - P1.y, S1_old.x - P1.x);

        // l0 radius = 0
        if (r0 < 1e-9) {
            const S0_new = { x: P0.x, y: P0.y };

            const S1_new = this.circleIntersect(
                P1.x, P1.y, r1,
                S0_new.x, S0_new.y, ete1,
                S1_old.x, S1_old.y
            );
            if (!S1_new) return null;

            const angle1_new = Math.atan2(S1_new.y - P1.y, S1_new.x - P1.x);

            return {
                S0: S0_new,
                S1: S1_new,
                angle0_delta: 0,
                angle1_delta: angle1_new - angle1_old
            };
        }

        // l1 radius = 0
        if (r1 < 1e-9) {
            const S1_new = { x: P1.x, y: P1.y };

            const S0_new = this.circleIntersect(
                P0.x, P0.y, r0,
                S1_new.x, S1_new.y, ete1,
                S0_old.x, S0_old.y
            );
            if (!S0_new) return null;

            const angle0_new = Math.atan2(S0_new.y - P0.y, S0_new.x - P0.x);

            return {
                S0: S0_new,
                S1: S1_new,
                angle0_delta: angle0_new - angle0_old,
                angle1_delta: 0
            };
        }


        // both radii > 0
        const S0_new = this.circleIntersect(
            P0.x, P0.y, r0,
            S1_old.x, S1_old.y, ete1,
            S0_old.x, S0_old.y
        );
        if (!S0_new) return null;

        const S1_new = this.circleIntersect(
            P1.x, P1.y, r1,
            S0_new.x, S0_new.y, ete1,
            S1_old.x, S1_old.y
        );
        if (!S1_new) return null;

        const angle0_new = Math.atan2(S0_new.y - P0.y, S0_new.x - P0.x);
        const angle1_new = Math.atan2(S1_new.y - P1.y, S1_new.x - P1.x);

        return {
            S0: S0_new,
            S1: S1_new,
            angle0_delta: angle0_new - angle0_old,
            angle1_delta: angle1_new - angle1_old
        };
    },

    rotatePointAround(center, point, angleRad) {
        const dx = point.x - center.x;
        const dy = point.y - center.y;

        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);

        const rx = dx * cosA - dy * sinA;
        const ry = dx * sinA + dy * cosA;

        return {
            x: center.x + rx,
            y: center.y + ry
        };
    },

    getAssciatedStaticJoints(linkId) {
        const JOINTS = store.model.JOINT.store;
        const link = store.model.LINK.store[linkId];
        const staticJointIds = [];
        for (const jId of link.jointIds) {
            const candidates = storeUtils.getLinksOfJoint(jId);
            for (const lId of candidates) {
                if (storeUtils.linkAnchored(lId)) continue;
                if (storeUtils.isSuspensionLink(lId)) continue;
                const staticLink = store.model.LINK.store[lId];
                for (const slJId of staticLink.jointIds) {
                    if (JOINTS[slJId].type === "STATIC" && !staticJointIds.includes(slJId)) {
                        staticJointIds.push(slJId);
                    }
                }
            }
        }
        return staticJointIds;
    },

    isValidRocker(linkId) {
        const link = store.model.LINK.store[linkId];
        let anchoredJointCount = 0;
        for (const jId of link.jointIds) {
            if (store.model.JOINT.store[jId].type !== "REVOLUTE" && store.model.JOINT.store[jId].anchored) {
                return false;
            }
            if (store.model.JOINT.store[jId].anchored) {
                anchoredJointCount++;
            }

        }
        if (anchoredJointCount === 1) return true;
        return false;
    },

    getDependantRockerJoint(linkId) {
        const link = store.model.LINK.store[linkId];
        const SHOCK = store.model.susp.shock;
        for (const jId of link.jointIds) {
            if (!store.model.JOINT.store[jId].anchored && jId !== SHOCK.start.jointId && jId !== SHOCK.end.jointId) {
                return jId;
            }
        }
    },

    isValidSecondLink(linkId) {
        const link = store.model.LINK.store[linkId];
        if (!storeUtils.isSuspensionLink(linkId)) return false;
        let revoluteJointCount = 0;
        for (const jId of link.jointIds) {
            if (store.model.JOINT.store[jId].type === "REVOLUTE") revoluteJointCount++;
            if (store.model.JOINT.store[jId].anchored) return false;
        }
        if (revoluteJointCount === 2) return true;
        return false;
    },

    isValidThirdLink(linkId) {
        const link = store.model.LINK.store[linkId];
        if (!storeUtils.isSuspensionLink(linkId)) return false;
        let revoluteJointCount = 0;
        let anchoredJointCount = 0;
        for (const jId of link.jointIds) {
            if (store.model.JOINT.store[jId].type === "REVOLUTE") revoluteJointCount++;
            if (store.model.JOINT.store[jId].anchored) anchoredJointCount++;
        }
        if (revoluteJointCount === 2 && anchoredJointCount === 1) return true;
        return false;
    },

    getSecondDependant(commonJointId) {
        const linkIds = storeUtils.getLinksOfJoint(commonJointId);
        for (const lId of linkIds) {
            if (storeUtils.isSuspensionLink(lId) && this.isValidSecondLink(lId)) {
                for (const jId of store.model.LINK.store[lId].jointIds) {
                    if (jId !== commonJointId && store.model.JOINT.store[jId].type === "REVOLUTE") {
                        return { lId: lId, jId: jId };
                    }
                }
            };
        }
    },

    getThirdDependant(commonJointId) {
        const linkIds = storeUtils.getLinksOfJoint(commonJointId);
        for (const lId of linkIds) {
            if (storeUtils.isSuspensionLink(lId) && this.isValidThirdLink(lId)) {
                for (const jId of store.model.LINK.store[lId].jointIds) {
                    if (jId !== commonJointId && store.model.JOINT.store[jId].type === "REVOLUTE") {
                        return { lId: lId, jId: jId };
                    }
                }
            };
        }
    },

    rotateStaticJointsOfLink(linkId, A0, B0, A1, B1) {
        const link = store.model.LINK.store[linkId];
        const JOINTS = store.model.JOINT.store;
        const LINKS = store.model.LINK.store;
        const transform = this.computeRigidTransform(A0, B0, A1, B1);
        const transformed = new Set();

        for (const jId of link.jointIds) {
            if (JOINTS[jId].type === "STATIC") {
                if (!transformed.has(jId)) {
                    const { x, y } = this.applyTransform({ x: JOINTS[jId].x, y: JOINTS[jId].y }, transform);
                    JOINTS[jId].x = x;
                    JOINTS[jId].y = y;
                    transformed.add(jId);
                }

                const linksIds = storeUtils.getLinksOfJoint(jId);
                for (const lId of linksIds) {
                    if (!storeUtils.isSuspensionLink(lId) && !storeUtils.linkAnchored(lId)) {
                        for (const _jId of LINKS[lId].jointIds) {
                            if (_jId !== jId && !transformed.has(_jId)) {
                                const { x, y } = this.applyTransform({ x: JOINTS[_jId].x, y: JOINTS[_jId].y }, transform);
                                JOINTS[_jId].x = x;
                                JOINTS[_jId].y = y;
                                transformed.add(_jId);
                            }
                        }
                    }
                }
            }
        }
    },

    computeRigidTransform(A0, B0, A1, B1) {
        const v0 = { x: B0.x - A0.x, y: B0.y - A0.y };
        const v1 = { x: B1.x - A1.x, y: B1.y - A1.y };

        const angle0 = Math.atan2(v0.y, v0.x);
        const angle1 = Math.atan2(v1.y, v1.x);

        const theta = angle1 - angle0;

        return { theta, A0, A1 };
    },

    applyTransform(P, { theta, A0, A1 }) {
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const px = P.x - A0.x;
        const py = P.y - A0.y;

        const rx = px * cos - py * sin;
        const ry = px * sin + py * cos;

        return {
            x: rx + A1.x,
            y: ry + A1.y
        };
    },

    getShockTangentAngles({ c0, r0, c1, r1, ete }) {
        const dx = c1.x - c0.x;
        const dy = c1.y - c0.y;
        const d = Math.hypot(dx, dy);

        const base = Math.atan2(dy, dx);
        const results = [];

        const h = Math.sqrt(Math.max(0, ete * ete - r1 * r1));

        const Dext = h + r1;
        const Dint = Math.abs(h - r1);

        function solveFor(D, type) {
            if (D < Math.abs(r0 - d) || D > r0 + d) return;

            const cosA = (r0 * r0 + d * d - D * D) / (2 * r0 * d);
            if (cosA < -1 || cosA > 1) return;

            const A = Math.acos(cosA);

            results.push({ angle: base + A, type });
            results.push({ angle: base - A, type });
        }

        solveFor(Dext, "external");
        solveFor(Dint, "internal");

        return results;
    },

    corotateRockers(rocker0, rocker1, angle0) {
        const JOINTS = store.model.JOINT.store;
        const d0_id = this.getDependantRockerJoint(rocker0.linkId);
        const d1_id = this.getDependantRockerJoint(rocker1.linkId);
        const d0 = JOINTS[d0_id]; // rocker0 dependant joint
        const d1 = JOINTS[d1_id]; // rocker1 dependant joint

        const t0_rotated = this.rotatePointAround({ x: rocker0.cx, y: rocker0.cy }, { x: rocker0.tx, y: rocker0.ty }, angle0); // rotated rocker0 shock joint
        const d0_rotated = this.rotatePointAround({ x: rocker0.cx, y: rocker0.cy }, { x: d0.x, y: d0.y }, angle0); // rotated rocker1 dependant joint

        const d1_rotated = this.circleIntersect( // rotated dependant for rocker1
            d0_rotated.x, d0_rotated.y, Math.hypot(d0.x - d1.x, d0.y - d1.y), // circle
            rocker1.cx, rocker1.cy, Math.hypot(rocker1.cx - d1.x, rocker1.cy - d1.y), // circle
            d1.x, d1.y // hint
        );

        const rigidTransform1 = this.computeRigidTransform( // rigid transform to get t1_rotated
            { x: d1.x, y: d1.y },
            { x: rocker1.cx, y: rocker1.cy },
            { x: d1_rotated?.x, y: d1_rotated?.y },
            { x: rocker1.cx, y: rocker1.cy },
        );

        const t1_rotated = this.applyTransform({ x: rocker1.tx, y: rocker1.ty }, rigidTransform1); // rotated rocker1 shock joint

        const ETE = Math.hypot(t0_rotated.x - t1_rotated.x, t0_rotated.y - t1_rotated.y); // distance between shock joints

        const result = {
            d0: { id: d0_id, point: d0_rotated },
            d1: { id: d1_id, point: d1_rotated },
            t0: t0_rotated,
            t1: t1_rotated,
            ETE: ETE
        }
        return result;
    },

    searchAngleRockerRocker(rocker0, rocker1, targetETE, tolerance = 0.01) {

        const scanAngleRange = (rocker0, rocker1, direction = +1, coarseStep = 0.05) => {
            let lo = 0;
            let hi = null;

            const start = 0;
            const end = direction > 0 ? Math.PI : -Math.PI;
            const step = direction > 0 ? coarseStep : -coarseStep;

            let prevETE = null;
            let prevSign = null;

            // --- 1) COARSE SCAN ---
            for (let a = start; direction > 0 ? a <= end : a >= end; a += step) {
                const r = this.corotateRockers(rocker0, rocker1, a);

                // stop on NaN
                if (!r || isNaN(r.ETE)) {
                    hi = a;
                    break;
                }

                // detect ETE inversion
                if (prevETE !== null) {
                    const diff = r.ETE - prevETE;
                    const sign = Math.sign(diff);

                    if (prevSign !== null && sign !== 0 && sign !== prevSign) {
                        // ETE changed direction → branch boundary
                        hi = a;
                        break;
                    }

                    if (sign !== 0) prevSign = sign;
                }

                prevETE = r.ETE;
                lo = a;
            }

            // whole range valid
            if (hi === null) return lo;

            // --- 2) BINARY REFINEMENT ---
            for (let i = 0; i < 20; i++) {
                const mid = 0.5 * (lo + hi);
                const r = this.corotateRockers(rocker0, rocker1, mid);

                if (!r || isNaN(r.ETE)) {
                    hi = mid;
                } else {
                    lo = mid;
                }
            }

            return lo;
        };


        const maxAngle = scanAngleRange(rocker0, rocker1, +1, 0.05);
        const minAngle = scanAngleRange(rocker0, rocker1, -1, 0.05);

        const errorAt = (angle) => {
            const result = this.corotateRockers(rocker0, rocker1, angle);
            if (!result || isNaN(result.ETE)) return { error: Infinity, result: null };
            return { error: Math.abs(result.ETE - targetETE), result };
        };

        let left = minAngle;
        let right = maxAngle;

        let best = { error: Infinity, result: null };

        // ternary-like search on error, not on monotonic ETE
        for (let i = 0; i < 60; i++) {
            const m1 = left + (right - left) / 3;
            const m2 = right - (right - left) / 3;

            const e1 = errorAt(m1);
            const e2 = errorAt(m2);

            if (e1.error < best.error) best = e1;
            if (e2.error < best.error) best = e2;

            if (e1.error <= tolerance) return e1.result;
            if (e2.error <= tolerance) return e2.result;

            // shrink towards lower error region
            if (e1.error < e2.error) {
                right = m2;
            } else {
                left = m1;
            }
        }

        return best.result;
    },

    searchAngleFloater(swingarm0Id, floaterId, swingarm1Id, targetETE, tolerance = 0.01) {
        const scanAngleRange = (direction = +1, coarseStep = 0.05) => {
            let lo = 0;
            let hi = null;
            const end = direction > 0 ? Math.PI * 2 : -Math.PI * 2;
            const step = direction > 0 ? coarseStep : -coarseStep;

            let prevETE = null;
            let prevSign = null;

            for (let a = 0; direction > 0 ? a <= end : a >= end; a += step) {
                let r;
                try { r = this.rotateSwingarm(swingarm0Id, floaterId, swingarm1Id, a); }
                catch { hi = a; break; }

                if (!r || isNaN(r.ETE)) { hi = a; break; }

                if (prevETE !== null) {
                    const diff = r.ETE - prevETE;
                    const sign = Math.sign(diff);
                    if (prevSign !== null && sign !== 0 && sign !== prevSign) { hi = a; break; }
                    if (sign !== 0) prevSign = sign;
                }

                prevETE = r.ETE;
                lo = a;
            }

            if (hi === null) return lo;

            for (let i = 0; i < 20; i++) {
                const mid = 0.5 * (lo + hi);
                let r;
                try { r = this.rotateSwingarm(swingarm0Id, floaterId, swingarm1Id, mid); }
                catch { hi = mid; continue; }
                if (!r || isNaN(r.ETE)) hi = mid;
                else lo = mid;
            }

            return lo;
        };

        const maxAngle = scanAngleRange(+1, 0.05);
        const minAngle = scanAngleRange(-1, 0.05);

        const errorAt = (angle) => {
            let result;
            try { result = this.rotateSwingarm(swingarm0Id, floaterId, swingarm1Id, angle); }
            catch { return { error: Infinity, result: null }; }
            if (!result || isNaN(result.ETE)) return { error: Infinity, result: null };
            return { error: Math.abs(result.ETE - targetETE), result };
        };

        let left = minAngle;
        let right = maxAngle;
        let best = { error: Infinity, result: null };

        for (let i = 0; i < 60; i++) {
            const m1 = left + (right - left) / 3;
            const m2 = right - (right - left) / 3;

            const e1 = errorAt(m1);
            const e2 = errorAt(m2);

            if (e1.error < best.error) best = e1;
            if (e2.error < best.error) best = e2;

            if (e1.error <= tolerance) return e1.result;
            if (e2.error <= tolerance) return e2.result;

            if (e1.error < e2.error) right = m2;
            else left = m1;
        }

        return best.result;
    },


    // functions for floating shock link case
    getSwingarmsLinkIds() {
        const LINKS = store.model.LINK.store;
        const JOINTS = store.model.JOINT.store;
        const swingarmLinkIds = [];
        const links = storeUtils.getSuspensionLinks();
        for (const lId of links) {
            let anchorCount = 0;
            for (const jId of LINKS[lId].jointIds) {
                if (JOINTS[jId].anchored) anchorCount++;
            }
            if (anchorCount === 1) swingarmLinkIds.push(lId);
        }
        return swingarmLinkIds;
    },

    getFloaterLinkIds() {
        const LINKS = store.model.LINK.store;
        const JOINTS = store.model.JOINT.store;
        const floaterLinkIds = [];
        const links = storeUtils.getSuspensionLinks();
        for (const lId of links) {
            let anchorCount = 0;
            for (const jId of LINKS[lId].jointIds) {
                if (JOINTS[jId].anchored) anchorCount++;
            }
            if (anchorCount === 0) floaterLinkIds.push(lId);
        }
        return floaterLinkIds;
    },

    getSwingarmDependant(linkId) {
        const LINKS = store.model.LINK.store;
        const JOINTS = store.model.JOINT.store;
        for (const jId of LINKS[linkId].jointIds) {
            if (JOINTS[jId].type === "REVOLUTE" && !JOINTS[jId].anchored) {
                return jId;
            }
        }
    },

    getFloaterShockJointId(floaterId) {
        const SHOCK = store.model.susp.shock;
        const LINKS = store.model.LINK.store;

        let anchoredShockJointId = null;
        let floaterShockJointId = null;

        for (const jId of LINKS[floaterId].jointIds) {
            if (jId === SHOCK.start.jointId) {
                floaterShockJointId = jId;
                anchoredShockJointId = SHOCK.end.jointId;
            }
            if (jId === SHOCK.end.jointId) {
                floaterShockJointId = jId;
                anchoredShockJointId = SHOCK.start.jointId;
            }
        }

        return { floaterShockJointId, anchoredShockJointId };
    },

    rotateSwingarm(swingarm0Id, floaterId, swingarm1Id, angle, hintX, hintY) {
        const JOINTS = store.model.JOINT.store;
        const shockJoints = this.getFloaterShockJointId(floaterId);
        const a = storeUtils.getAnchoredJointsOfLink(swingarm0Id)[0];
        const b = this.getSwingarmDependant(swingarm0Id);
        const d = storeUtils.getAnchoredJointsOfLink(swingarm1Id)[0];
        const c = this.getSwingarmDependant(swingarm1Id);
        const floaterShockJoint = JOINTS[shockJoints.floaterShockJointId];
        const anchoredShockJoint = JOINTS[shockJoints.anchoredShockJointId];

        const distanceCD = Math.hypot(JOINTS[c].x - JOINTS[d].x, JOINTS[c].y - JOINTS[d].y);
        const distanceBC = Math.hypot(JOINTS[b].x - JOINTS[c].x, JOINTS[b].y - JOINTS[c].y)

        const bR = this.rotatePointAround({ x: JOINTS[a].x, y: JOINTS[a].y }, { x: JOINTS[b].x, y: JOINTS[b].y }, angle);
        const cR = this.circleIntersect(bR.x, bR.y, distanceBC, JOINTS[d].x, JOINTS[d].y, distanceCD, hintX ? hintX : JOINTS[c].x, hintY ? hintY : JOINTS[c].y);

        const floaterTransform = this.computeRigidTransform({ x: JOINTS[b].x, y: JOINTS[b].y }, { x: JOINTS[c].x, y: JOINTS[c].y }, bR, cR);
        const floaterShockJointR = this.applyTransform({ x: floaterShockJoint.x, y: floaterShockJoint.y }, floaterTransform);

        return {
            points: {
                a: { value: { x: JOINTS[a].x, y: JOINTS[a].y }, before: { x: JOINTS[a].x, y: JOINTS[a].y }, id: a },
                b: { value: bR, before: { x: JOINTS[b].x, y: JOINTS[b].y }, id: b },
                c: { value: cR, before: { x: JOINTS[c].x, y: JOINTS[c].y }, id: c },
                d: { value: { x: JOINTS[d].x, y: JOINTS[d].y }, before: { x: JOINTS[d].x, y: JOINTS[d].y }, id: d },
                sF: { value: floaterShockJointR, id: shockJoints.floaterShockJointId },
                sA: { value: { x: anchoredShockJoint.x, y: anchoredShockJoint.y }, id: shockJoints.anchoredShockJointId },
            },
            ETE: Math.hypot(floaterShockJointR.x - anchoredShockJoint.x, floaterShockJointR.y - anchoredShockJoint.y)
        }
    },


    findAngleForETE(swingarm0, floater, swingarm1, minAngle, maxAngle, targetETE, tolerance = 0.01) { // deprecated?    09  

        let left = minAngle;
        let right = maxAngle;

        let hint = null;

        // determine direction
        const leftETE = this.rotateSwingarm(swingarm0, floater, swingarm1, left).ETE;
        const rightETE = this.rotateSwingarm(swingarm0, floater, swingarm1, right).ETE;

        const increasing = rightETE > leftETE;

        for (let i = 0; i < 50; i++) {
            const mid = (left + right) / 2;

            let result;
            try {
                result = this.rotateSwingarm(
                    swingarm0,
                    floater,
                    swingarm1,
                    mid,
                    hint?.x ?? null,
                    hint?.y ?? null
                );
            } catch (err) {
                right = mid;
                continue;
            }

            hint = result.points.c;

            const diff = result.ETE - targetETE;

            if (Math.abs(diff) <= tolerance) {
                return {
                    angle: mid,
                    points: result.points,
                    ETE: result.ETE
                };
            }

            // direction
            if (increasing) {
                if (diff > 0) right = mid;
                else left = mid;
            } else {
                if (diff > 0) left = mid;
                else right = mid;
            }
        }

        return null;
    },

    getRearSuspensionTravel() {
        const SHOCK = store.model.susp.shock;
        const JOINTS = store.model.JOINT.store;

        const minETE = SHOCK.ETE - SHOCK.stroke;
        const maxETE = SHOCK.ETE;

        let lookupArray = [];
        let lastAxlePosition = null;
        let travel = 0;

        for (let ETE = maxETE; ETE >= minETE - 0.05; ETE -= 0.1) {
            const snapshotJoints = store.snapshot.model.JOINT.store;
            for (const id in JOINTS) {
                JOINTS[id].x = snapshotJoints[id].x;
                JOINTS[id].y = snapshotJoints[id].y;
            }

            SHOCK.ETE = ETE;

            try {
                this.solve(false);
                if (lastAxlePosition) {
                    const delta = Math.abs(JOINTS["3"].y - lastAxlePosition.y);
                    travel += delta;

                    // stop if travel has stalled — degenerate geometry
                    if (lookupArray.length > 10 && delta < 0.001) break;
                }
                lookupArray.push({
                    stroke: maxETE - ETE,
                    travel,
                    chainline: this.computeChainline(store.model),
                    model: storeUtils.deepClone(store.model)
                });
                lastAxlePosition = { x: JOINTS["3"].x, y: JOINTS["3"].y };
            } catch (e) {
                store.model = store.snapshot.model;
            }
        }

        if (store.modelType === "ANGLE") {
            const yValues = lookupArray.map(e => e.model.JOINT.store["3"].y);
            const diffs = [];
            for (let i = 1; i < yValues.length; i++) {
                diffs.push(Math.abs(yValues[i] - yValues[i - 1]));
            }
            const meanDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
            const variance = diffs.reduce((a, b) => a + (b - meanDiff) ** 2, 0) / diffs.length;
            const noise = Math.sqrt(variance);

            const NOISE_THRESHOLD = 0.01;
            if (noise > NOISE_THRESHOLD) {
                const rawY = lookupArray.map(e => e.model.JOINT.store["3"].y);
                let smoothedY = [...rawY];
                const PASSES = Math.max(15, Math.min(Math.round(noise * 20000), 1000));

                for (let pass = 0; pass < PASSES; pass++) {
                    const prev = [...smoothedY];
                    for (let i = 1; i < smoothedY.length - 1; i++) {
                        smoothedY[i] = (prev[i - 1] + prev[i] + prev[i + 1]) / 3;
                    }
                }

                for (let i = 0; i < lookupArray.length; i++) {
                    lookupArray[i].model.JOINT.store["3"].y = smoothedY[i];
                }
            }
        }

        // leverage rate using vertical displacement
        for (let i = 1; i < lookupArray.length - 1; i++) {
            const dVertical = Math.abs(lookupArray[i + 1].model.JOINT.store["3"].y - lookupArray[i - 1].model.JOINT.store["3"].y);
            const dStroke = lookupArray[i + 1].stroke - lookupArray[i - 1].stroke;
            lookupArray[i].leverageRate = dStroke !== 0
                ? Math.round((dVertical / dStroke) * 1000) / 1000
                : 0;
        }
        lookupArray[0].leverageRate = lookupArray[1].leverageRate;
        const n = lookupArray.length - 1;
        const dVertical = Math.abs(lookupArray[n].model.JOINT.store["3"].y - lookupArray[n - 2].model.JOINT.store["3"].y);
        const dStroke = lookupArray[n].stroke - lookupArray[n - 2].stroke;
        lookupArray[n].leverageRate = dStroke !== 0
            ? Math.round((dVertical / dStroke) * 1000) / 1000
            : 0;

        // chain growth relative to first entry
        const cl0 = lookupArray[0]?.chainline;
        const chain0 = cl0 ? Math.hypot(cl0.B.x - cl0.A.x, cl0.B.y - cl0.A.y) : 0;

        for (let i = 0; i < lookupArray.length; i++) {
            const cl = lookupArray[i].chainline;
            const len = cl ? Math.hypot(cl.B.x - cl.A.x, cl.B.y - cl.A.y) : 0;
            lookupArray[i].chainGrowth = Math.round((len - chain0) * 100) / 100;
        }

        // interpolate flat sections in chain growth
        for (let i = 1; i < lookupArray.length - 1; i++) {
            if (lookupArray[i].chainGrowth === lookupArray[i - 1].chainGrowth) {
                let end = i;
                while (end < lookupArray.length - 1 && lookupArray[end].chainGrowth === lookupArray[i - 1].chainGrowth) {
                    end++;
                }
                const startVal = lookupArray[i - 1].chainGrowth;
                const endVal = lookupArray[end].chainGrowth;
                const steps = end - (i - 1);
                for (let j = i; j < end; j++) {
                    lookupArray[j].chainGrowth = startVal + (endVal - startVal) * ((j - (i - 1)) / steps);
                }
                i = end;
            }
        }

        const snapshotJoints = store.snapshot.model.JOINT.store;
        for (const id in JOINTS) {
            JOINTS[id].x = snapshotJoints[id].x;
            JOINTS[id].y = snapshotJoints[id].y;
        }
        store.model.susp.shock.travel = Math.round(travel);
        store.ui.suspensionSliders.strokeTravelLookup = lookupArray;
        SHOCK.ETE = maxETE;
    },

    findStrokeForTravel(targetTravel) {
        const lookupArray = store.ui.suspensionSliders.strokeTravelLookup;
        let lo = 0;
        let hi = lookupArray.length - 1;

        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (lookupArray[mid].travel < targetTravel) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }

        // check lo and lo-1 to find closest
        if (lo > 0 && Math.abs(lookupArray[lo - 1].travel - targetTravel) < Math.abs(lookupArray[lo].travel - targetTravel)) {
            return lookupArray[lo - 1].stroke;
        }
        return lookupArray[lo].stroke;
    },

    updateModelAtTravel(targetTravel) {
        const lookupArray = store.ui.suspensionSliders.strokeTravelLookup;
        if (!lookupArray) return;
        if (!store.snapshot?.model?.susp?.shock) return;
        let lo = 0, hi = lookupArray.length - 1;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (lookupArray[mid].travel < targetTravel) lo = mid + 1;
            else hi = mid;
        }
        if (lo > 0 && Math.abs(lookupArray[lo - 1].travel - targetTravel) < Math.abs(lookupArray[lo].travel - targetTravel)) lo--;

        const entry = lookupArray[lo];

        if (!entry) throw new Error("Model not constrained.")

        const JOINTS = store.model.JOINT.store;
        const SHOCK = store.model.susp.shock;
        const snapshotSHOCK = store.snapshot.model.susp.shock;

        for (const id in entry.model.JOINT.store) {
            JOINTS[id].x = entry.model.JOINT.store[id].x;
            JOINTS[id].y = entry.model.JOINT.store[id].y;
        }

        SHOCK.stroke = snapshotSHOCK.stroke - entry.stroke;
        SHOCK.ETE = snapshotSHOCK.ETE - entry.stroke;
    },

    updateModelAtStroke(targetStroke) {
        const lookupArray = store.ui.suspensionSliders.strokeTravelLookup;
        if (!lookupArray) throw new Error("Model not iterable.");
        if (!store.snapshot?.model?.susp?.shock) throw new Error("Missing snapshot.");;
        let lo = 0, hi = lookupArray.length - 1;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (lookupArray[mid].stroke < targetStroke) lo = mid + 1;
            else hi = mid;
        }
        if (lo > 0 && Math.abs(lookupArray[lo - 1].stroke - targetStroke) < Math.abs(lookupArray[lo].stroke - targetStroke)) lo--;

        const entry = lookupArray[lo];

        const JOINTS = store.model.JOINT.store;
        const SHOCK = store.model.susp.shock;
        const snapshotSHOCK = store.snapshot.model.susp.shock;

        if (!entry) throw new Error("Model not constrained.")

        for (const id in entry.model.JOINT.store) {
            JOINTS[id].x = entry.model.JOINT.store[id].x;
            JOINTS[id].y = entry.model.JOINT.store[id].y;
        }

        SHOCK.stroke = snapshotSHOCK.stroke - entry.stroke;
        SHOCK.ETE = snapshotSHOCK.ETE - entry.stroke;
    },

    applyGeometry() {
        const FORK = store.model.susp.fork;
        const snapshot = store.snapshot.model;
        const jointStore = store.model.JOINT.store;

        const rimDF = store.model.wheels.f.rimDiameter;
        const rimDR = store.model.wheels.r.rimDiameter;
        const tyreHF = store.model.wheels.f.tyreHeight;
        const tyreHR = store.model.wheels.r.tyreHeight;

        const snapshotFork = snapshot.susp?.fork;

        if (FORK.visible && !FORK.preview && jointStore["3"].visible && snapshotFork) {
            // use snapshot unit vector directly
            const forkCrown = { x: snapshotFork.crown.x, y: snapshotFork.crown.y };
            const forkUnitVector = { x: snapshotFork.unitVector.x, y: snapshotFork.unitVector.y };

            // compute new base and axle using current ATC 
            const newBase = { x: forkCrown.x + forkUnitVector.x * FORK.ATC, y: forkCrown.y + forkUnitVector.y * FORK.ATC };
            const newAxle = { x: newBase.x + forkUnitVector.y * FORK.offset, y: newBase.y + -forkUnitVector.x * FORK.offset };

            const targetYF = -(rimDF / 2 + tyreHF);
            const A = { x: jointStore["3"].x, y: jointStore["3"].y };

            const rotationF = this.rotateToTargetY(A, newAxle, targetYF).rad;
            const rotatedAxleF = this.rotatePointAround(A, newAxle, rotationF);
            const rotatedBase = this.rotatePointAround(A, newBase, rotationF);
            const rotatedCrown = this.rotatePointAround(A, forkCrown, rotationF);
            for (const key in jointStore) {
                const rotated = this.rotatePointAround(A, { x: jointStore[key].x, y: jointStore[key].y }, rotationF);
                jointStore[key].x = rotated.x;
                jointStore[key].y = rotated.y;
            }

            const targetYR = -(rimDR / 2 + tyreHR);
            const rotationR = this.rotateToTargetY(rotatedAxleF, A, targetYR).rad;
            const rotatedAxleR = this.rotatePointAround(rotatedAxleF, A, rotationR);
            const rotatedBase2 = this.rotatePointAround(rotatedAxleF, rotatedBase, rotationR);
            const rotatedCrown2 = this.rotatePointAround(rotatedAxleF, rotatedCrown, rotationR);
            for (const key in jointStore) {
                const rotated = this.rotatePointAround(rotatedAxleF, { x: jointStore[key].x, y: jointStore[key].y }, rotationR);
                jointStore[key].x = rotated.x;
                jointStore[key].y = rotated.y;
            }

            FORK.base = { x: rotatedBase2.x, y: rotatedBase2.y, referenceX: snapshotFork.base.x, referenceY: snapshotFork.base.y };
            FORK.crown = { x: rotatedCrown2.x, y: rotatedCrown2.y, referenceX: snapshotFork.crown.x, referenceY: snapshotFork.crown.y };
            FORK.axle = { x: rotatedAxleF.x, y: rotatedAxleF.y, referenceX: snapshotFork.axle.x, referenceY: snapshotFork.axle.y };
            FORK.unitVector = { x: (FORK.base.x - FORK.crown.x) / FORK.ATC, y: (FORK.base.y - FORK.crown.y) / FORK.ATC };
            FORK.angle = -(Math.atan2(FORK.unitVector.x, FORK.unitVector.y) * 180 / Math.PI - 90);
            store.model.JOINT.store["2"].x = rotatedAxleF.x;
            store.model.JOINT.store["3"].x = rotatedAxleR.x;

            store.model.JOINT.store["3"].y = -(rimDR / 2 + tyreHR);
            store.model.JOINT.store["2"].y = -(rimDF / 2 + tyreHF);

            // make bb the reference point
            const oldBB = store.snapshot.model.JOINT.store["1"];
            const newBB = store.model.JOINT.store["1"];
            const bbDelta = { x: oldBB.x - newBB.x, y: oldBB.y - newBB.y };
            for (const key in jointStore) {
                jointStore[key].x = jointStore[key].x + bbDelta.x;
                jointStore[key].y = jointStore[key].y + bbDelta.y;
            }

            FORK.base = { x: rotatedBase2.x + bbDelta.x, y: rotatedBase2.y + bbDelta.y, referenceX: snapshotFork.base.x + bbDelta.x, referenceY: snapshotFork.base.y + bbDelta.y };
            FORK.crown = { x: rotatedCrown2.x + bbDelta.x, y: rotatedCrown2.y + bbDelta.y, referenceX: snapshotFork.crown.x + bbDelta.x, referenceY: snapshotFork.crown.y + bbDelta.y };
            FORK.axle = { x: rotatedAxleF.x + bbDelta.x, y: rotatedAxleF.y + bbDelta.y, referenceX: snapshotFork.axle.x + bbDelta.x, referenceY: snapshotFork.axle.y + bbDelta.y };

            if (store.ui.suspensionSliders.strokeTravelLookup) {
                const lookup = store.ui.suspensionSliders.strokeTravelLookup;
                const rotationTotal = rotationF + rotationR;

                store.ui.suspensionSliders.axlePath = lookup.map(entry => {
                    const raw = entry.model.JOINT.store["3"];
                    // apply rotationF around A
                    let p = this.rotatePointAround(A, { x: raw.x, y: raw.y }, rotationF);
                    // apply rotationR around rotatedAxleF
                    p = this.rotatePointAround(rotatedAxleF, p, rotationR);
                    // apply bbDelta
                    return { x: p.x + bbDelta.x, y: p.y + bbDelta.y };
                });
            }
        }
    },

    rotateToTargetY(A, B, targetY) {
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const r = Math.hypot(dx, dy);
        if (r === 0) return null;
        const dyPrime = targetY - A.y;
        if (Math.abs(dyPrime) > r) return null;
        const dxPrime = Math.sqrt(r * r - dyPrime * dyPrime);
        const angle0 = Math.atan2(dy, dx);
        const angle1a = Math.atan2(dyPrime, dxPrime);
        const angle1b = Math.atan2(dyPrime, -dxPrime);
        const norm = r => ((r + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        let radA = norm(angle1a - angle0);
        let radB = norm(angle1b - angle0);
        const rad = Math.abs(radA) <= Math.abs(radB) ? radA : radB;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        return { result: { x: A.x + dx * cosA - dy * sinA, y: A.y + dx * sinA + dy * cosA }, rad, deg: rad * 180 / Math.PI };
    },

    computeChainline(model) {
        const JOINTS = model.JOINT.store;
        const dtrain = model.dtrain;
        const ring = dtrain.ring;
        const idler = dtrain.idler.upper;
        const sprocket = dtrain.sprocket;
        const beltdrive = dtrain.beltdrive;

        const pitch = !beltdrive ? 12.7 : 11;
        const ringD = ring.size * pitch / Math.PI;
        const idlerD = idler.size * pitch / Math.PI;
        const sprocketD = sprocket.size * pitch / Math.PI;

        const outerTangents = (ax, ay, ar, bx, by, br) => {
            const dx = bx - ax; const dy = by - ay;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < 1e-9) return [];
            const r = (ar - br) / d;
            if (r * r > 1) return [];
            const c = Math.sqrt(Math.max(0, 1 - r * r));
            return [-1, 1].map(j => ({
                A: { x: ax + ar * (dx * r - j * dy * c) / d, y: ay + ar * (dy * r + j * dx * c) / d },
                B: { x: bx + br * (dx * r - j * dy * c) / d, y: by + br * (dy * r + j * dx * c) / d }
            }));
        };

        const horizontalChainline = (ax, ay, ar, bx, by, br) => {
            const t = outerTangents(ax, ay, ar, bx, by, br);
            if (!t.length) return null;
            return t[0].A.y < t[1].A.y ? t[0] : t[1];
        };

        try {
            if (sprocket.jointId && idler.jointId && sprocket.size && idler.size) {
                return horizontalChainline(
                    JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2,
                    JOINTS[idler.jointId].x, JOINTS[idler.jointId].y, idlerD / 2
                );
            }
            if (sprocket.jointId && ring.jointId && sprocket.size && ring.size) {
                return horizontalChainline(
                    JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2,
                    JOINTS[ring.jointId].x, JOINTS[ring.jointId].y, ringD / 2
                );
            }
        } catch (e) { }
        return null;
    },

    getRealChainline() {
        const ring = store.model.dtrain.ring;
        const idler = store.model.dtrain.idler.upper;
        const sprocket = store.model.dtrain.sprocket;
        const beltdrive = store.model.dtrain.beltdrive === "true";

        const ringD = ring.size * (!beltdrive ? 12.7 : 11) / Math.PI;
        const idlerD = idler.size * (!beltdrive ? 12.7 : 11) / Math.PI;
        const sprocketD = sprocket.size * (!beltdrive ? 12.7 : 11) / Math.PI;

        const JOINTS = store.model.JOINT.store;

        let sprocketIdlerChainline = null;
        let sprocketRingChainline = null;
        let idlerRingChainline = null;

        try {
            sprocketIdlerChainline = mathUtils.horizontalChainline(JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2, JOINTS[idler.jointId].x, JOINTS[idler.jointId].y, idlerD / 2);
        } catch (e) { };
        try {
            sprocketRingChainline = mathUtils.horizontalChainline(JOINTS[sprocket.jointId].x, JOINTS[sprocket.jointId].y, sprocketD / 2, JOINTS[ring.jointId].x, JOINTS[ring.jointId].y, ringD / 2);
        } catch (e) { };
        try {
            idlerRingChainline = mathUtils.verticalChainline(JOINTS[idler.jointId].x, JOINTS[idler.jointId].y, idlerD / 2, JOINTS[ring.jointId].x, JOINTS[ring.jointId].y, ringD / 2);
        } catch (e) { };

        if (sprocketIdlerChainline) return sprocketIdlerChainline;
        if (sprocketRingChainline) return sprocketRingChainline;
    },
};
