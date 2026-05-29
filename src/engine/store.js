import { createContext } from "react";
import { storeUtils } from "./storeUtils";
import { events } from "./events";
import { preferences } from "../config/preferences";

export const store = {
    // CANVAS
    canvas: {
        scale: 1,
        offset: {
            x: 0,
            y: 0
        },
        width: 0,
        height: 0,
        viewBox: null,
        ref: null
    },

    //MOUSE
    mouse: {
        window: {
            x: null,
            y: null
        },
        canvas: {
            x: null,
            y: null
        },
        onCanvas: false,
        obscured: false
    },

    // USER INTERFACE
    ui: {
        CONTEXTMENU: {
            canvas: storeUtils.createContextMenu(["ContextMenu_Canvas", "LinkPreview"]),
            fileButton: storeUtils.createContextMenu(["ContextMenu_FileButton", "Toolbar"]),
            viewButton: storeUtils.createContextMenu(["ContextMenu_ViewButton", "Toolbar"]),
            viewButtonNewBreakout: storeUtils.createContextMenu(["ContextMenu_ViewButtonNewBreakout"]),
            viewButtonSaveBreakout: storeUtils.createContextMenu(["ContextMenu_ViewButtonSaveBreakout"]),
            rimDiameterR: storeUtils.createContextMenu(["ContextMenu_RimDiameterR"]),
            rimDiameterF: storeUtils.createContextMenu(["ContextMenu_RimDiameterF"]),
            geometry: storeUtils.createContextMenu(["ContextMenu_Geometry"]),
            geometryBreakoutJointType: storeUtils.createContextMenu(["ContextMenu_GeometryBreakoutJointType"]),
            geometryBreakoutPosition: storeUtils.createContextMenu(["ContextMenu_GeometryBreakoutPosition"]),
            geometryBreakoutHeadAngle: storeUtils.createContextMenu(["ContextMenu_GeometryBreakoutHeadAngle"]),

            blueprint: storeUtils.createContextMenu("[ContextMenu_Blueprint]"),
            resetAll() {
                this.canvas.reset();
                this.fileButton.reset();
                this.viewButton.reset();
                this.rimDiameterR.reset();
                this.rimDiameterF.reset();
                this.viewButtonNewBreakout.reset();
                this.viewButtonSaveBreakout.reset();
                this.geometry.reset();
                this.geometryBreakoutJointType.reset();
                this.geometryBreakoutPosition.reset();
                this.blueprint.reset();
            }
        },
        linkPreview: {
            polygon: {
                linkId: null,
                jointId: null,
                active: false,
                reset() {
                    this.linkId = null;
                    this.jointId = null;
                    this.active = false;
                }
            },
            line: {
                start: {
                    jointId: null,
                    x: null,
                    y: null
                },
                end: {
                    jointId: null,
                    x: null,
                    y: null
                },
                constraint: {
                    x: null,
                    y: null
                },
                length: null,
                angle: null,
                active: false,
                reset() {
                    this.start.jointId = null,
                        this.start.x = null,
                        this.start.y = null,
                        this.end.jointId = null,
                        this.end.x = null,
                        this.end.y = null,
                        this.length = null,
                        this.angle = null,
                        this.active = false,
                        this.constraint.x = null,
                        this.constraint.y = null
                }
            }
        },
        referenceImage: {
            url: null,
            naturalSize: null,
            position: null,
            preview: {
                x: 0,
                y: 0,
                scale: 1
            },
            bb: {
                x: null,
                y: null
            },
            rearAxle: {
                x: null,
                y: null
            },
            effectTrigger: false, //move to flags
        },
        suspensionSliders: {
            chained: false,
            measurement: "%",
            lastMeasurement: null,
            rear: {
                key: "Rear",
                value: null,
                topValue: null,
                bottomValue: null,
                maxValue: null,
                minValue: null,
                baseValue: null
            },
            front: {
                key: "Front",
                value: null,
                topValue: null,
                bottomValue: null,
                maxValue: null,
                minValue: null,
                baseValue: null
            },
            strokeTravelLookup: null,
            reset() {
                this.rear = {
                    key: "Rear",
                    value: null,
                    topValue: null,
                    bottomValue: null,
                    maxValue: null,
                    minValue: null,
                    baseValue: null
                }
                this.front = {
                    key: "Front",
                    value: null,
                    topValue: null,
                    bottomValue: null,
                    maxValue: null,
                    minValue: null,
                    baseValue: null
                },
                this.strokeTravelLookup = null
            }
        }
    },

    // MODEL
    snapshot: {
        model: null,
    },
    modelType: null,
    model: {
        LINK: {
            counter: 2,
            store: {
                "1": {
                    jointIds: ["4", "5"],
                    focus: false,
                    visible: false,
                }
            },
            linkOrder: ["1"]
        },
        JOINT: {
            jointHovered: false,
            onEdit: false,
            counter: 6,
            store: {
                "1": {
                    x: 0,
                    y: -350,
                    type: "STATIC",
                    anchored: true,
                    visible: true,
                    constraint: {
                        y: (X, Y) => Math.max(-500, Math.min(0, Y)),
                        x: (X, Y) => Math.max(-200, Math.min(200, X)),
                        after: () => {
                            if (store.ui.referenceImage.url && preferences.getLocalStorage("view_show-reference-image") === "true") {
                                events.emit("ReferenceImage");
                            }
                        }
                    }
                },
                "2": {
                    x: null,
                    y: null,
                    type: "STATIC",
                    anchored: null,
                    visible: false,
                    constraint: {
                        y: (X, Y) => Y = store.model.JOINT.store["2"].y,
                        x: (X, Y) => (X < 200 ? 200 : X),
                        after: () => {
                            const forkAxle = store.model.susp.fork.axle;
                            const forkCrown = store.model.susp.fork.crown;
                            const forkBase = store.model.susp.fork.base;

                            if (forkAxle.x !== null && forkAxle.y !== null && forkCrown.x !== null && forkCrown.y !== null && forkBase.x !== null && forkBase.y !== null) {
                                const deltaX = store.model.JOINT.store["2"].referencePosition.x - store.model.JOINT.store["2"].x;
                                forkAxle.x = forkAxle.referenceX - deltaX;
                                forkCrown.x = forkCrown.referenceX - deltaX;
                                forkBase.x = forkBase.referenceX - deltaX;
                                forkAxle.referenceX = forkAxle.x;
                                forkCrown.referenceX = forkCrown.x;
                                forkBase.referenceX = forkBase.x;
                                store.model.JOINT.store["4"].x = store.model.JOINT.store["4"].referencePosition.x - deltaX;
                                store.model.JOINT.store["5"].x = store.model.JOINT.store["5"].referencePosition.x - deltaX;
                                events.emit("Joint4");
                                events.emit("Joint5");
                                storeUtils.emitForLinksOfJoint("4");
                                storeUtils.emitForLinksOfJoint("5");
                                events.emit("Fork");
                                events.emit("Wheels");
                            }
                        }
                    }
                },
                "3": {
                    x: null,
                    y: null,
                    type: "STATIC",
                    anchored: null,
                    visible: false,
                    constraint: {
                        y: (x, Y) => Y = store.model.JOINT.store["3"].y,
                        x: (X, Y) => (X > -200 ? -200 : X),
                        after: () => { events.emit("Wheels"); }
                    }
                },
                "4": {
                    x: null,
                    y: null,
                    type: "STATIC",
                    anchored: true,
                    visible: false,
                },
                "5": {
                    x: null,
                    y: null,
                    type: "STATIC",
                    anchored: true,
                    visible: false,
                    constraint: {
                        x: (X, Y) => {
                            const u = store.model.susp.fork.unitVector;
                            const origin = {
                                x: store.model.JOINT.store["4"].x,
                                y: store.model.JOINT.store["4"].y
                            };
                            const minY = origin.y - 20;

                            const dx = X - origin.x;
                            const dy = Y - origin.y;

                            let t = dx * u.x + dy * u.y;
                            let projY = origin.y + t * u.y;

                            if (projY > minY) {
                                t = (minY - origin.y) / u.y;
                            }

                            return origin.x + t * u.x;
                        },

                        y: (X, Y) => {
                            const u = store.model.susp.fork.unitVector;
                            const origin = {
                                x: store.model.JOINT.store["4"].x,
                                y: store.model.JOINT.store["4"].y
                            };
                            const minY = origin.y - 20;

                            const dx = X - origin.x;
                            const dy = Y - origin.y;

                            let t = dx * u.x + dy * u.y;
                            let projY = origin.y + t * u.y;

                            if (projY > minY) {
                                t = (minY - origin.y) / u.y;
                            }

                            return origin.y + t * u.y;
                        },
                        after: () => { }

                    }
                }
            }
        },
        bb: {
            jointId: 1,
        },
        wheels: {
            f: {
                rimDiameter: null,
                tyreHeight: null,
                jointId: 2,
                reset() {
                    this.rimDiameter = null;
                    this.tyreHeight = null;
                    this.jointId = null;
                }
            },
            r: {
                rimDiameter: null,
                tyreHeight: null,
                jointId: 3,
                reset() {
                    this.rimDiameter = null;
                    this.tyreHeight = null;
                    this.jointId = null;
                }
            }
        },
        brakes: {
            f: {

            },
            r: {
                linkId: null,
            }
        },
        geo: {
            HTL: null,
            ST: {
                linkId: null,
                angle: null,
                reset() {
                    this.linkId = null,
                        this.angle = null
                }
            },
            reach: null,
            stack: null,
            WB: null,
            FC: null,
            RC: null,
        },
        susp: {
            shock: {
                ETE: null,
                stroke: null,
                start: {
                    x: null,
                    y: null,
                    jointId: null
                },
                end: {
                    x: null,
                    y: null,
                    jointId: null
                },
                unitVector: null,
                preview: false,
                visible: false,
                reset() {
                    this.ETE = null;
                    this.stroke = null;
                    this.start.x = null;
                    this.start.y = null;
                    this.start.jointId = null;
                    this.end.x = null;
                    this.end.y = null;
                    this.end.jointId = null;
                    this.unitVector = null;
                    this.preview = false;
                    this.visible = false;
                },
                startConstraint: {
                    x: (X, Y) => {
                        const endJoint = store.model.JOINT.store[store.model.susp.shock.end.jointId];
                        const center = { x: endJoint.x, y: endJoint.y };
                        const radius = store.model.susp.shock.ETE;

                        const dx = X - center.x;
                        const dy = Y - center.y;

                        const len = Math.hypot(dx, dy) || 1;

                        const ux = dx / len;
                        return center.x + ux * radius;
                    },
                    y: (X, Y) => {
                        const endJoint = store.model.JOINT.store[store.model.susp.shock.end.jointId];
                        const center = { x: endJoint.x, y: endJoint.y };
                        const radius = store.model.susp.shock.ETE;

                        const dx = X - center.x;
                        const dy = Y - center.y;

                        const len = Math.hypot(dx, dy) || 1;

                        const uy = dy / len;
                        return center.y + uy * radius;
                    },
                    after: () => { }
                },
                endConstraint: {
                    x: (X, Y) => {
                        const startJoint = store.model.JOINT.store[store.model.susp.shock.start.jointId];
                        const center = { x: startJoint.x, y: startJoint.y };
                        const radius = store.model.susp.shock.ETE;
                        const dx = X - center.x;
                        const dy = Y - center.y;

                        const len = Math.hypot(dx, dy) || 1;

                        const ux = dx / len;
                        return center.x + ux * radius;
                    },
                    y: (X, Y) => {
                        const startJoint = store.model.JOINT.store[store.model.susp.shock.start.jointId];
                        const center = { x: startJoint.x, y: startJoint.y };
                        const radius = store.model.susp.shock.ETE;
                        const dx = X - center.x;
                        const dy = Y - center.y;

                        const len = Math.hypot(dx, dy) || 1;

                        const uy = dy / len;
                        return center.y + uy * radius;
                    },
                    after: () => { }
                },
            },
            fork: {
                ATC: null,
                travel: null,
                offset: null,
                preview: false,
                crown: {
                    x: null,
                    y: null,
                    referenceX: null,
                    referenceY: null
                },
                base: {
                    x: null,
                    y: null,
                    referenceX: null,
                    referenceY: null
                },
                axle: {
                    x: null,
                    y: null,
                    referenceX: null,
                    referenceY: null
                },
                vector: null,
                angle: null,
                visible: false,
                reset() {
                    this.ATC = null;
                    this.travel = null;
                    this.offset = null;
                    this.preview = false;
                    this.crown.x = null;
                    this.crown.y = null;
                    this.base.x = null;
                    this.base.y = null;
                    this.axle.x = null;
                    this.axle.y = null;
                    this.vector = null;
                    this.angle = null;
                    this.visible = false;
                }
            }
        },
        dtrain: {
            beltdrive: false,
            ring: {
                jointId: "1",
                size: null
            },
            sprocket: {
                jointId: "3",
                size: null
            },
            idler: {
                upper: {
                    jointId: null,
                    size: null
                },
            },
            chainline: null
        },
        centerOfMass: {
            xOffset: 0,
            yOffset: -700
        }
    },


    output: {
        messages: [],

        addMessage(msg) {
            if (typeof msg !== "string" || msg.trim() === "") return;

            const now = new Date();
            const timestamp = now.toLocaleTimeString("en-GB", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });

            this.messages.push({
                timestamp,
                message: msg
            });

            if (this.messages.length > 10) {
                this.messages.shift();
            }
        }
    },

    transform: {
        rotate: {
            center: null,
            angle: null,
            active: false,
            reset() {
                this.center = null;
                this.angle = null;
                this.active = false;
            }
        }
    },

    analysis: {
        wIC: null,
        bIC: null
    },

    flags: {
        geometryLayer: {
            rerunFlipFlop: true,
            analysisMode: false,
            ignore: false,
        },
        analysis: {
            saveSnapshotFlipFlop: true,
        },
        app: {
            rerunFlipFlop: true,
        }
    }

};
