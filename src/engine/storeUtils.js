import { store } from "./store"
import { events } from "./events";
import { preferences } from "../config/preferences";

export const storeUtils = {

    createContextMenu: (alertKeys) => ({
        anchor: { x: null, y: null },
        svg: { x: null, y: null },
        containerRef: null,
        parent: null,
        ref: null,
        active: false,
        emitKey: alertKeys[0],
        alertKeys,
        selectedValue: null,
        remoteChildren: null,

        reset() {
            this.anchor.x = null;
            this.anchor.y = null;
            this.svg.x = null;
            this.svg.y = null;
            this.containerRef = null;
            this.parent = null;
            this.ref = null;
            this.active = false;
            this.selectedValue = null;
            this.remoteChildren = null;
            if (store.mouse.obscured) store.mouse.obscured = false;

            for (const k of this.alertKeys) {
                events.emit(k);
            }
        }
    }),

    saveConfigForkAtc: (key, value) => {
        const travel = localStorage.getItem("config_fork-travel");

        if (travel !== null && travel !== "") {
            const travelNum = Number(travel);
            const atcMin = travelNum + 300;
            const atcMax = travelNum + 500;

            if (value < atcMin || value > atcMax) {
                localStorage.removeItem("config_fork-travel");
                events.emit("config_fork-travel");
            }
        }
        localStorage.setItem(key, value);
    },

    saveConfigForkTravel: (key, value) => {
        const atc = localStorage.getItem("config_fork-ATC");

        if (atc !== null && atc !== "") {
            const atcNum = Number(atc);
            const travelNum = Number(value);
            const atcMin = travelNum + 300;
            const atcMax = travelNum + 500;

            if (atcNum < atcMin || atcNum > atcMax) {
                localStorage.removeItem("config_fork-ATC");
                events.emit("config_fork-ATC");
            }
        }
        localStorage.setItem(key, value);
    },

    saveConfigForkOffset: (key, value) => {
        localStorage.setItem(key, value);
    },

    saveConfigShockETE: (key, value) => {
        const stroke = localStorage.getItem("config_shock-stroke");

        if (stroke !== null && stroke !== "") {
            const strokeNum = Number(stroke);
            const e2eNum = Number(value);
            const e2eMin = strokeNum * 3;
            const e2eMax = strokeNum * 5;

            if (e2eNum < e2eMin || e2eNum > e2eMax) {
                localStorage.removeItem("config_shock-stroke");
                events.emit("config_shock-stroke");
            }
        }
        localStorage.setItem(key, value);
    },

    saveConfigRimDF: (key, value) => {
        localStorage.setItem(key, value);
    },

    saveConfigRimDR: (key, value) => {
        localStorage.setItem(key, value);
    },

    saveConfigShockStroke: (key, value) => {
        const e2e = localStorage.getItem("config_shock-ETE");

        if (e2e !== null && e2e !== "") {
            const e2eNum = Number(e2e);
            const strokeNum = Number(value);
            const strokeMin = e2eNum * 0.20;
            const strokeMax = e2eNum * 0.35;

            if (strokeNum < strokeMin || strokeNum > strokeMax) {
                localStorage.removeItem("config_shock-ETE");
                events.emit("config_shock-ETE");
            }
        }
        localStorage.setItem(key, value);
    },

    saveConfigTyreHR: (key, value) => {
        console.log(value);
        localStorage.setItem(key, value);
    },

    getScale() {
        const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));
        return preferences.getLocalStorage("view_scale-link-width") === "true" ? store.canvas.scale * (BASE_SCALE / window.innerWidth) : BASE_SCALE / window.innerWidth;
    },

    calculateBBDrop(ax, ay, bx, by, px, py) {
        if (ax === bx) {
            return 0;
        }

        const m = (by - ay) / (bx - ax);
        const c = ay - m * ax;

        const yLine = m * px + c;

        return py - yLine;
    },

    distance(ax, ay, bx, by) {
        const dx = bx - ax;
        const dy = by - ay;
        return Math.sqrt(dx * dx + dy * dy);
    },

    createJoint(x, y, type) {
        const joints = store.model.JOINT;
        const id = joints.counter++;
        joints.store[String(id)] = { x: x, y: y, type: type, visible: true, anchored: false };
        return String(id);
    },

    anchorJoint(id) {
        const joint = store.model.JOINT.store[id];
        if (joint.anchored) {
            joint.anchored = false;
        } else {
            joint.anchored = true;
        }
        //if (store.axleF.jointId === id) store.axleF.reset();
        //if (store.axleR.jointId === id) store.axleR.reset();
        events.emit(`Joint${id}`);

        const linkStore = store.model.LINK.store;
        for (const key in linkStore) {
            if (linkStore[key].jointIds.includes(id)) {
                events.emit(`Link${key}`);
            }
        }
    },

    deleteJoint(id) {
        if (id === "1" || id === "2" || id === "3" || id === "4") return;
        const jointStore = store.model.JOINT.store;
        const linkStore = store.model.LINK.store;
        if (!jointStore[id]) return;

        const shock = store.model.susp.shock;
        let newJointId = null;

        if (id === shock.start.jointId || id === shock.end.jointId) {

            const other = id === shock.start.jointId ? shock.end.jointId : shock.start.jointId;

            shock.reset();
            events.emit("Shock");

            if (storeUtils.linkCountOfJoint(other) === 0) {
                this.deleteJoint(other);
            } else {
                newJointId = this.createJoint(store.model.JOINT.store[other].x, store.model.JOINT.store[other].y, store.model.JOINT.store[other].type);
                store.model.JOINT.store[newJointId].anchored = store.model.JOINT.store[other].anchored;
                for (const key in linkStore) {
                    if (linkStore[key].jointIds.includes(other)) {
                        this.addJointToLink(key, newJointId);
                    }
                }
                this.deleteJoint(other);
            }

            events.emit(`Joint${other}`);
        }

        if (id === store.model.dtrain.idler.upper.jointId) {
            store.model.dtrain.idler.upper.jointId = null;
        }

        // delete joint
        delete jointStore[id];
        events.emit(`Joint${id}`);

        // update links
        const linksToDeleteIds = [];
        for (const key in linkStore) {
            const link = linkStore[key];

            if (link.jointIds.includes(id)) {
                if (link.jointIds.length < 3) {
                    linksToDeleteIds.push(key);
                } else {
                    link.jointIds = link.jointIds.filter(jId => jId !== id);
                    events.emit(`Link${key}`);
                }
            }
        }

        for (const lId of linksToDeleteIds) {
            this.deleteLink(lId);
        }
        events.emit("JointGroup");
    },

    jointIsShared(id) {
        const linkStore = store.model.LINK.store;
        let check = false;
        for (const key in linkStore) {
            if (linkStore[key].jointIds.includes(id)) {
                if (!check) {
                    check = true;
                } else {
                    return true;
                }
            }
        }
        return false;
    },

    splitJoint(id) {
        if (!this.jointIsShared) return;
        console.log("splitting");

        const jointToSplit = store.model.JOINT.store[id];
        const linkStore = store.model.LINK.store;
        const linkOrder = store.model.LINK.linkOrder;
        const SHOCK = store.model.susp.shock;

        const isShockStartJoint = SHOCK.start.jointId === id;
        const isShockEndJoint = SHOCK.end.jointId === id;

        linkOrder.map(key => {
            const link = linkStore[key];
            const index = link.jointIds.indexOf(id);

            if (index !== -1) {
                const newJointId = this.createJoint(
                    jointToSplit.x,
                    jointToSplit.y,
                    jointToSplit.type,
                );
                store.model.JOINT.store[newJointId].anchored = jointToSplit.anchored;
                link.jointIds[index] = newJointId;
                if (isShockStartJoint) {
                    SHOCK.start.jointId = newJointId;
                    store.model.JOINT.store[newJointId].constraint = jointToSplit.constraint;
                }
                if (isShockEndJoint) SHOCK.end.jointId = newJointId;
            }
        })

        this.deleteJoint(id);
        events.emit("JointGroup");
    },

    changeJointType(id, newType) {
        const JOINTS = store.model.JOINT.store;
        const LINKS = store.model.LINK.store; 
        JOINTS[id].type = newType;
        if (newType === "STATIC") {
            const linkIds = this.getLinksOfJoint(id);
            for (const lId of linkIds) {
                console.log(lId);
                if (lId === store.model.brakes.r.linkId) {
                    let revoluteJointCount = 0;
                    for (const jId of LINKS[lId].jointIds) {
                        if (JOINTS[jId].type === "REVOLUTE") revoluteJointCount++;
                    }
                    if (revoluteJointCount < 2) store.model.brakes.r.linkId = null;
                    events.emit(`Link${lId}`);
                }
            }
        }
        events.emit(`Joint${id}`);
        this.emitForLinksOfJoint(id);
    },

    addJointToLink(linkId, jointId) {
        const link = store.model.LINK.store[linkId];
        link.jointIds = [...link.jointIds, jointId];

        const seattubeId = store.model.geo.ST.linkId;
        if (linkId === seattubeId) store.model.geo.ST.linkId = null;
        events.emit(`Link${linkId}`);
    },

    createLink(joint0Id, joint1Id) {
        const links = store.model.LINK;
        const id = links.counter++;
        links.store[String(id)] = { jointIds: [joint0Id, joint1Id], visible: true, focus: true };
        links.linkOrder.push(String(id));
        //this.focusAllLinks();
        return String(id);
    },

    removeOrphanJoints() {
        const LINK = store.model.LINK;
        const linkStore = LINK.store;
        const usedJointIds = new Set();
        const SHOCK = store.model.susp.shock;
        const jointStore = store.model.JOINT.store;
        for (const key in linkStore) {
            for (const jId of linkStore[key].jointIds) {
                usedJointIds.add(jId);
            }
        }
        for (const key in jointStore) {
            if (!usedJointIds.has(key)) {
                if (key !== "1" && key !== "2" && key !== "3" && key !== "4" && key !== SHOCK.start.jointId && key !== SHOCK.end.jointId) {
                    delete jointStore[key];
                }
            }
            events.emit(`Joint${key}`);
        }
    },

    deleteLink(id) {
        const LINK = store.model.LINK;
        const linkStore = LINK.store;
        if (!linkStore[id]) return;

        const jointStore = store.model.JOINT.store;

        // delete link
        const jointIds = linkStore[id].jointIds;
        delete linkStore[id];

        // remove from linkOrder
        const index = LINK.linkOrder.indexOf(id);
        if (index !== -1) {
            LINK.linkOrder.splice(index, 1);
        }
        events.emit(`Link${id}`);

        // remove orphan joints
        this.removeOrphanJoints()

        if (store.model.geo.ST.linkId === id) store.model.geo.ST.linkId = null;
        if (store.model.brakes.r.linkId === id) store.model.brakes.r.linkId = null;
        //events.emit("LinkGroup");
    },

    anchorAllJointsOfLink(id) {
        const link = store.model.LINK.store[id];
        const jointStore = store.model.JOINT.store;
        for (const jId of link.jointIds) {
            if ("2,3,4,5".includes(jId)) continue;
            if (jointStore[jId].anchored) continue; 
            this.anchorJoint(jId);
        }
    },

    disanchorAllJointsOfLink(id) {
        const link = store.model.LINK.store[id];
        const jointStore = store.model.JOINT.store;
        for (const jId of link.jointIds) {
            if ("2,3,4,5".includes(jId)) continue;
            if (!jointStore[jId].anchored) continue; 
            this.anchorJoint(jId);
        }
    },

    linkAnchored(id) {
        const link = store.model.LINK.store[id];
        const jointStore = store.model.JOINT.store;
        if (!link) return;

        let check = false;
        for (const jId of link.jointIds) {
            if (jointStore[jId].anchored) {
                if (check) {
                    return true;
                } else {
                    check = true;
                }
            }
        }
        return false;
    },

    assignRearBrakeLink(id) {
        const prevLinkId = store.model.brakes.r.linkId;

        if (prevLinkId === id) {
            store.model.brakes.r.linkId = null;
            events.emit(`Link${id}`);
            return;
        }
        store.model.brakes.r.linkId = id;
        if (store.model.geo.ST.linkId === id) store.model.geo.ST.linkId = null;
        events.emit(`Link${id}`);
        events.emit(`Link${prevLinkId}`);
    },

    assignUpperIdlerJoint(id) {
        const prevJointId = store.model.dtrain.idler.upper.jointId;

        if (prevJointId === id) {
            store.model.dtrain.idler.upper.jointId = null;
            events.emit(`Joint${id}`);
            events.emit("Drivetrain");
            return;
        }
        store.model.dtrain.idler.upper.jointId = id;

        //if (store.model.dtrain.idler.lower.jointId === id) store.model.dtrain.idler.lower.jointId === null;

        events.emit(`Joint${id}`);
        events.emit(`Joint${prevJointId}`);
        events.emit("Drivetrain");
    },

    assignLowerIdlerJoint(id) {
        const prevJointId = store.model.dtrain.idler.lower.jointId;

        if (prevJointId === id) {
            store.model.dtrain.idler.lower.jointId = null;
            events.emit(`Joint${id}`);
            return;
        }
        store.model.dtrain.idler.lower.jointId = id;

        //if (store.model.dtrain.idler.uppder.jointId === id) store.model.dtrain.idler.upper.jointId === null;

        events.emit(`Joint${id}`);
        events.emit(`Joint${prevJointId}`);
    },

    assignHeadtubeLink(id) {
        let headtubeLink = null;
        const linkStore = store.model.LINK.linkStore;

        for (const key in linkStore) {
            if (linkStore[key].jointIds.length > 2) continue;
            if (linkStore[key].jointIds.includes(id)) {
                if (!headtubeLink) {
                    headtubeLink = linkStore[key];
                } else {
                    const headtubeLinkCompareJoint = headtubeLink.jointIds.find(el => el.id !== targetId)?.value;
                    console.log(headtubeLinkCompareJoint);
                }
            }
        }
    },

    assignSeattubeLink(id) {
        const prevLinkId = store.model.geo.ST.linkId;
        if (id === prevLinkId) {
            store.model.geo.ST.linkId = null;
            events.emit(`Link${id}`);
            return;
        }
        store.model.geo.ST.linkId = id;

        this.anchorAllJointsOfLink(id);

        if (store.model.brakes.r.linkId === id) store.model.brakes.r.linkId = null;

        events.emit(`Link${id}`);
        events.emit(`Link${prevLinkId}`);
    },

    positionShock(jointId = null) {
        const SHOCK = store.model.susp.shock;

        if (!preferences.getLocalStorage("config_shock-ETE") || !preferences.getLocalStorage("config_shock-stroke")) {
            store.output.addMessage("CONFIG_ERROR: Shock undefined.");
            events.emit("Debug");
            return false;
        }

        SHOCK.reset();
        storeUtils.removeOrphanJoints();
        SHOCK.preview = true;
        SHOCK.visible = true;

        if (jointId) {
            SHOCK.start.jointId = jointId;
        } else {
            SHOCK.start.x = store.ui.CONTEXTMENU.canvas.svg.x;
            SHOCK.start.y = store.ui.CONTEXTMENU.canvas.svg.y;
            store.ui.CONTEXTMENU.canvas.reset();
        }

        events.emit("Shock");
        if (jointId) events.emit(`Joint${jointId}`);

        return true;
    },

    emitForLinksOfJoint(id) {
        for (const key in store.model.LINK.store) {
            if (store.model.LINK.store[key].jointIds.includes(id)) {
                events.emit(`Link${key}`);
            }
        }
    },

    bringLinkToFront(id) {
        const linkOrder = store.model.LINK.linkOrder;
        if (linkOrder.length < 2) return;

        const index = linkOrder.indexOf(id);
        if (index === -1) { console.log("dont reorder"); return };
        if (index === linkOrder.length - 1) { console.log("dont reorder"); return };

        linkOrder.splice(index, 1);
        linkOrder.push(id);

        events.emit("JointGroup");
        events.emit("LinkGroup");
    },

    sendLinkToBack(id) {
        const linkOrder = store.model.LINK.linkOrder;
        if (linkOrder.length < 2) return;

        const index = linkOrder.indexOf(id);
        if (index === -1) return;
        if (index === 0) return;

        linkOrder.splice(index, 1);
        linkOrder.unshift(id);

        events.emit("JointGroup");
        events.emit("LinkGroup");
    },

    linkCountOfJoint(id) {
        const linkStore = store.model.LINK.store;
        let linkCount = 0;
        for (const key in linkStore) {
            if (linkStore[key].jointIds.includes(id)) linkCount++;
        }
        return linkCount;
    },

    getLinksOfJoint(jointId) {
        const linkStore = store.model.LINK.store;
        const result = [];

        for (const linkId in linkStore) {
            const link = linkStore[linkId];
            if (link.jointIds.includes(jointId)) {
                result.push(linkId);
            }
        }

        return result;
    },

    getSuspensionLinksOfJoint(jointId) {
        const linkStore = store.model.LINK.store;
        const result = [];

        for (const linkId in linkStore) {
            const link = linkStore[linkId];
            if (link.jointIds.includes(jointId) && this.isSuspensionLink(linkId)) {
                result.push(linkId);
            }
        }

        return result;
    },

    getAnchoredJointsOfLink(linkId) {
        const linkStore = store.model.LINK.store;
        const jointStore = store.model.JOINT.store;

        const link = linkStore[linkId];
        if (!link) return [];

        const anchored = [];

        for (const jId of link.jointIds) {
            const joint = jointStore[jId];
            if (joint && joint.anchored) {
                anchored.push(jId);
            }
        }

        return anchored;
    },

    getRevoluteJointsOfLink(linkId) {
        const link = store.model.LINK.store[linkId];
        if (!link) return [];

        const revolute = [];

        for (const jId of link.jointIds) {
             const joint = store.model.JOINT.store[jId];
            if (joint && joint.type === "REVOLUTE") {
                revolute.push(jId);
            }
        }
        
        return revolute;
    },

    isSuspensionLink(linkId) {
        const JOINTS = store.model.JOINT.store;
        const link = store.model.LINK.store[linkId];
        if (!link) return;

        if (this.linkAnchored(linkId)) return false;

        let revoluteCount = 0;

        for (const jId of link.jointIds) {
            if (JOINTS[jId].type === "REVOLUTE") {
                revoluteCount++;
            }
        }

        return revoluteCount >= 2 && revoluteCount <= 3;
    },

    getSuspensionLinks() {
        const links = store.model.LINK.store;
        const suspensionLinks = [];

        for (const linkId in links) {
            if (this.isSuspensionLink(linkId)) {
                suspensionLinks.push(linkId);
            }
        }

        return suspensionLinks;
    },

    clearOutput() {
        store.output.messages = [];
        events.emit("Debug");
    },

    deepClone(obj, hash = new WeakMap()) {
        if (obj === null || typeof obj !== "object") return obj;
        if (hash.has(obj)) return hash.get(obj);

        const result = Array.isArray(obj) ? [] : {};

        hash.set(obj, result);

        for (const key in obj) {
            const value = obj[key];
            result[key] = this.deepClone(value, hash);
        }

        return result;
    },

    updateModel(data) {
        if (!data) return;

        // MODEL
        const MODEL = data.model;
        store.model.LINK = MODEL.LINK;
        for (let i = MODEL.JOINT.counter; i < store.model.JOINT.counter; i++) {
            delete store.model.JOINT.store[i];
        }
        store.model.JOINT.counter = MODEL.JOINT.counter;
        store.model.JOINT.jointHovered = MODEL.JOINT.jointHovered;
        store.model.JOINT.onEdit = MODEL.JOINT.onEdit;
        store.model.JOINT.selectedJointId = MODEL.JOINT.selectedJointId;
        for (const key in MODEL.JOINT.store) {
            if (store.model.JOINT.store[key]) {
                store.model.JOINT.store[key].x = MODEL.JOINT.store[key].x;
                store.model.JOINT.store[key].y = MODEL.JOINT.store[key].y;
                store.model.JOINT.store[key].type = MODEL.JOINT.store[key].type;
                store.model.JOINT.store[key].anchored = MODEL.JOINT.store[key].anchored;
                store.model.JOINT.store[key].visible = MODEL.JOINT.store[key].visible;
                store.model.JOINT.store[key].visible = MODEL.JOINT.store[key].visible;
                events.emit(`Joint${key}`);
            } else { //adding missing joints
                store.model.JOINT.store[key] = {
                    x: MODEL.JOINT.store[key].x,
                    y: MODEL.JOINT.store[key].y,
                    type: MODEL.JOINT.store[key].type,
                    anchored: MODEL.JOINT.store[key].anchored,
                    visible: MODEL.JOINT.store[key].visible
                }
            }
        }
        for (const key in store.model.JOINT.store) { //removing orphan joints
            if (!MODEL.JOINT.store[key]) {
                delete store.model.JOINT.store[key];
            }
        }
        store.model.susp.fork.ATC = MODEL.susp.fork.ATC;
        store.model.susp.fork.travel = MODEL.susp.fork.travel;
        store.model.susp.fork.offset = MODEL.susp.fork.offset;
        store.model.susp.fork.visible = MODEL.susp.fork.visible;
        store.model.susp.fork.axle = MODEL.susp.fork.axle;
        store.model.susp.fork.base = MODEL.susp.fork.base;
        store.model.susp.fork.crown = MODEL.susp.fork.crown;
        store.model.susp.fork.angle = MODEL.susp.fork.angle;
        store.model.susp.fork.unitVector = MODEL.susp.fork.unitVector;

        store.model.susp.shock.ETE = MODEL.susp.shock.ETE;
        store.model.susp.shock.stroke = MODEL.susp.shock.stroke;
        store.model.susp.shock.visible = MODEL.susp.shock.visible;
        store.model.susp.shock.oldETE = MODEL.susp.shock.oldETE;
        store.model.susp.shock.ETE = MODEL.susp.shock.ETE;
        store.model.susp.shock.start = MODEL.susp.shock.start;
        store.model.susp.shock.end = MODEL.susp.shock.end;

        store.model.dtrain.idler.upper = MODEL.dtrain.idler.upper;

        store.model.brakes = MODEL.brakes;

        if (store.model.JOINT.store[store.model.susp.shock.start.jointId]) {
            store.model.JOINT.store[store.model.susp.shock.start.jointId].constraint = store.model.susp.shock.startConstraint;
        }
        if (store.model.JOINT.store[store.model.susp.shock.end.jointId]) {
            store.model.JOINT.store[store.model.susp.shock.end.jointId].constraint = store.model.susp.shock.endConstraint;
        }

        // CONFIG
        const CONFIG = data.config;
        localStorage.setItem("config_fork-ATC", CONFIG.forkATC ? CONFIG.forkATC : "");
        localStorage.setItem("config_fork-travel", CONFIG.forkTravel ? CONFIG.forkTravel : "");
        localStorage.setItem("config_fork-offset", CONFIG.forkOffset ? CONFIG.forkOffset : "");
        localStorage.setItem("config_shock-ETE", CONFIG.shockETE ? CONFIG.shockETE : "");
        localStorage.setItem("config_shock-stroke", CONFIG.shockStroke ? CONFIG.shockStroke : "");
        localStorage.setItem("config_rim-D-F", CONFIG.rimDF ? CONFIG.rimDF : "");
        localStorage.setItem("config_rim-D-R", CONFIG.rimDR ? CONFIG.rimDR : "");
        localStorage.setItem("config_tyre-H-F", CONFIG.tyreHF ? CONFIG.tyreHF : "");
        localStorage.setItem("config_tyre-H-R", CONFIG.tyreHR ? CONFIG.tyreHR : "");
        localStorage.setItem("config_drivetrain-ring-size", CONFIG.drivetrainRingSize ? CONFIG.drivetrainRingSize : "");
        localStorage.setItem("config_drivetrain-sprocket-size", CONFIG.drivetrainSprocketSize ? CONFIG.drivetrainSprocketSize : "");
        localStorage.setItem("config_drivetrain-upper-idler-size", CONFIG.drivetrainUpperIdlerSize ? CONFIG.drivetrainUpperIdlerSize : "");
        localStorage.setItem("config_drivetrain-beltdrive", CONFIG.drivetrainBeltdrive ? CONFIG.drivetrainBeltdrive : "");
    },

    stringifyModelAndConfig(includeConfig = true) {
        const config = {
            forkATC: includeConfig ? localStorage.getItem("config_fork-ATC") : null,
            forkTravel: includeConfig ? localStorage.getItem("config_fork-travel") : null,
            forkOffset: includeConfig ? localStorage.getItem("config_fork-offset") : null,
            shockETE: includeConfig ? localStorage.getItem("config_shock-ETE") : null,
            shockStroke: includeConfig ? localStorage.getItem("config_shock-stroke") : null,
            rimDF: includeConfig ? localStorage.getItem("config_rim-D-F") : null,
            rimDR: includeConfig ? localStorage.getItem("config_rim-D-R") : null,
            tyreHF: includeConfig ? localStorage.getItem("config_tyre-H-F") : null,
            tyreHR: includeConfig ? localStorage.getItem("config_tyre-H-R") : null,
            drivetrainRingSize: includeConfig ? localStorage.getItem("config_drivetrain-ring-size") : null,
            drivetrainSprocketSize: includeConfig ? localStorage.getItem("config_drivetrain-sprocket-size") : null,
            drivetrainUpperIdlerSize: includeConfig ? localStorage.getItem("config_drivetrain-upper-idler-size") : null,
            drivetrainBeltdrive: includeConfig ? localStorage.getItem("config_drivetrain-beltdrive") : null,
        };

        const exportString = JSON.stringify({
            model: store.model,
            config: config
        });

        return exportString;
    },

    saveModelString(key, includeConfig) {
        const modelString = this.stringifyModelAndConfig(includeConfig);
        localStorage.setItem(key, modelString);
    },

    loadModel(key) {
        const modelString = localStorage.getItem(key);
        if (!modelString) return false;
        const data = JSON.parse(modelString);
        this.updateModel(data);
        return true;
    },

    newModel() {
        if (!confirm("Create a new model and clear existing?")) return;
        localStorage.removeItem("modelString");
        localStorage.removeItem("config_fork-ATC");
        localStorage.removeItem("config_fork-travel");
        localStorage.removeItem("config_fork-offset");
        localStorage.removeItem("config_shock-ETE");
        localStorage.removeItem("config_shock-stroke");
        localStorage.removeItem("config_rim-D-F");
        localStorage.removeItem("config_rim-D-R");
        localStorage.removeItem("config_tyre-H-F");
        localStorage.removeItem("config_tyre-H-R");
        localStorage.removeItem("config_drivetrain-ring-size");
        localStorage.removeItem("config_drivetrain-sprocket-size");
        localStorage.removeItem("config_drivetrain-upper-idler-size");
        localStorage.removeItem("config_drivetrain-beltdrive");
        this.loadModel("baseModelString");
        store.model.susp.fork.reset();
        store.model.susp.shock.reset();
        store.flags.geometryLayer.rerun = true;
        store.flags.geometryLayer.version++;
        store.flags.geometryLayer.rerunFlipFlop = !store.flags.geometryLayer.rerunFlipFlop;
        window.location.reload();
    },

    exportModel() {
        const exportString = this.stringifyModelAndConfig();

        const blob = new Blob([exportString], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = "model.json";
        a.click();

        URL.revokeObjectURL(url);
    },

    importModel() {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/json";

        input.onchange = async (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const text = await file.text();
            const data = JSON.parse(text);

            if (!data.model) throw new Error("IMPORT_ERROR: Model undefined.");
            if (!data.model) throw new Error("IMPORT_ERROR: Config undefined.");

            this.updateModel(data);

            storeUtils.saveModelString("importedModelString"); //saves empty model string in local storage;
            
            window.location.reload();
        };

        input.click(); //open file selector
    },

    forkFromHeadAngle(angleDeg) {
        const FORK = store.model.susp.fork;
        const JOINTS = store.model.JOINT.store;

        if (Math.abs(angleDeg - FORK.angle) < 0.00000000000001) return;

        const angleRad = angleDeg * Math.PI / 180;

        const newBase = {
            x: FORK.axle.x + -FORK.offset * Math.sin(angleRad),
            y: FORK.axle.y + FORK.offset * Math.cos(angleRad)
        };
        const newUnitVector = {x: Math.cos(angleRad), y: Math.sin(angleRad)};
        const newCrown = {
            x: newBase.x - FORK.ATC * newUnitVector.x,
            y: newBase.y - FORK.ATC * newUnitVector.y,
        };

        const HTL = Math.hypot(JOINTS["4"].x - JOINTS["5"].x, JOINTS["4"].y - JOINTS["5"].y); 
        JOINTS["4"].x = newCrown.x;
        JOINTS["4"].referenceX = newCrown.x;
        JOINTS["4"].y = newCrown.y;
        JOINTS["4"].referenceY = newCrown.y;
        JOINTS["5"].x = newCrown.x - HTL * newUnitVector.x;
        JOINTS["5"].referenceX = newCrown.x - HTL * newUnitVector.x;
        JOINTS["5"].y = newCrown.y - HTL * newUnitVector.y;
        JOINTS["5"].referenceY = newCrown.y - HTL * newUnitVector.y;

        FORK.base = newBase;
        FORK.crown = newCrown;
        FORK.unitVector = newUnitVector;
        FORK.angle = angleDeg;

        events.emit("Fork");
        events.emit("Joint4");
        events.emit("Joint5");
    },

    getRockerPivots(linkId) {
        const JOINTS = store.model.JOINT.store;
        const joints = store.model.LINK.store[linkId]?.jointIds;
        if (!joints) throw new Error("Rocker arm missing.")
        const pivots = [];
        for (const jId of joints) {
            const joint = store.model.JOINT.store[jId];
            if (joint.type === "STATIC") continue;
            if (store.model.susp.shock.start.jointId === jId && !JOINTS[jId].anchored) continue;
            if (store.model.susp.shock.end.jointId === jId && !JOINTS[jId].anchored) continue;
            pivots.push({x: joint.x, y: joint.y});
        }
        return pivots;
    },

    getSuspensionLinkOfStaticJoint(jointId) {
        const LINKS = store.model.LINK.store;
        const linkIds = this.getLinksOfJoint(jointId);
        const resultIds = new Set([]);
        for (const lId of linkIds) {
            for (const jId of LINKS[lId].jointIds) {
                const suspensionLinkIds = this.getSuspensionLinksOfJoint(jId);
                if (suspensionLinkIds.length > 2) return null;
                if(suspensionLinkIds[0]) resultIds.add(suspensionLinkIds[0]);
            }
        }
        if (resultIds.size > 1) return null;
        return resultIds;
    }

};