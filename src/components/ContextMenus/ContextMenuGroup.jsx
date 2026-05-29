import { useRef, useEffect } from "react";
import { useUpdate } from "../../engine/useUpdate";
import ContextMenu from "./ContextMenu";
import { store } from "../../engine/store";
import { events } from "../../engine/events";
import { style } from "../../config/style";
import Slider from "./Slider";
import { preferences } from "../../config/preferences";
import { storeUtils } from "../../engine/storeUtils";
import { dbUtils } from "../../engine/dbUtils";

const ContextMenuGroup = () => {
    // this structure because I was not sure at the start whether I would need simultaneous dropdowns
    useUpdate("ContextMenuGroup");

    const openBreakout = (e, contextMenu) => {
        const rect = e.target.getBoundingClientRect();
        contextMenu.parent = e.target;
        contextMenu.containerRef = store.ui.CONTEXTMENU.canvas.containerRef;
        contextMenu.anchor = { x: rect.width, y: 0 }
        contextMenu.active = true;
        events.emit(contextMenu.emitKey);
    }

    const closeBreakout = (contextMenu) => {
        contextMenu.reset();
        events.emit(contextMenu.emitKey);
    }

    const handleAddFrontWheel = () => {
        if (store.ui.CONTEXTMENU.canvas.svg.x < 200) {
            store.output.addMessage("CONSTRAINT_ERROR: x∈[-∞;-200]");
            events.emit("Debug");
            store.ui.CONTEXTMENU.canvas.reset();
            return;
        }
        store.model.JOINT.store[2].x = store.ui.CONTEXTMENU.canvas.svg.x;
        store.model.JOINT.store[2].visible = true;
        store.ui.CONTEXTMENU.canvas.reset();
        events.emit("Joint2");
        events.emit("Wheels");
        events.emit("Debug");
    }

    const handleAddRearWheel = () => {
        if (store.ui.CONTEXTMENU.canvas.svg.x > -200) {
            store.output.addMessage("CONSTRAINT_ERROR: x∈[200;∞]");
            events.emit("Debug");
            store.ui.CONTEXTMENU.canvas.reset();
            return;
        }
        store.model.JOINT.store[3].x = store.ui.CONTEXTMENU.canvas.svg.x;
        store.model.JOINT.store[3].visible = true;
        store.ui.CONTEXTMENU.canvas.reset();
        events.emit("Joint3");
        events.emit("Wheels");
        events.emit("Debug");
        events.emit("Drivetrain");
    }

    const handleViewToggle = (key) => {
        if (preferences.getLocalStorage(key) === "true") {
            localStorage.setItem(key, "false");
        } else {
            localStorage.setItem(key, "true");
        }
        events.emit("ContextMenuGroup");
        events.emit("LinkGroup");
        events.emit("JointGroup");
        events.emit("Fork");
        events.emit("Shock");
        events.emit("ValueAxis");
        events.emit("Antisquat");
        events.emit("Antirise");
        events.emit("Trail");
    }

    const handleReferenceImageToggle = (key) => {
        if (preferences.getLocalStorage(key) === "true") {
            localStorage.setItem(key, "false");
        } else {
            localStorage.setItem(key, "true");
        }
        events.emit("ContextMenuGroup");
        events.emit("ReferenceImage");
    }

    const handleCreateLink = () => {
        const linkPreview = store.ui.linkPreview.line;
        linkPreview.start.x = store.ui.CONTEXTMENU.canvas.svg.x;
        linkPreview.start.y = store.ui.CONTEXTMENU.canvas.svg.y;
        linkPreview.active = true;
        events.emit(linkPreview);
        store.ui.CONTEXTMENU.canvas.reset();
    }

    const handleReferenceImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        dbUtils.saveImageToIndexedDB(file);
        localStorage.setItem("reference-image_bb-x", "");
        localStorage.setItem("reference-image_bb-y", "");
        localStorage.setItem("reference-image_rear-axle-x", "");
        localStorage.setItem("reference-image_rear-axle-y", "");
        events.emit("ReferenceImageSetup");
        store.ui.CONTEXTMENU.canvas.reset();
        dbUtils.loadReferenceImage((url) => {
            store.ui.referenceImage.url = url;
        });
        events.emit("ReferenceImage");
        events.emit("GeometryLayer");
        store.ui.referenceImage.effectTrigger = !store.ui.referenceImage.effectTrigger;
    }

    const handleRemoveReferenceImage = (e) => {
        dbUtils.deleteReferenceImage();
        store.ui.CONTEXTMENU.canvas.reset();
        store.ui.referenceImage.url = null;
        events.emit("ReferenceImage");
        events.emit("Canvas");
    }

    const handlePositionShock = () => {
        storeUtils.positionShock();
        store.ui.CONTEXTMENU.canvas.reset();
    }

    const handlePositionCOM = () => {
        store.model.centerOfMass.xOffset = store.ui.CONTEXTMENU.canvas.svg.x - store.model.JOINT.store["1"].x;
        store.model.centerOfMass.yOffset = store.ui.CONTEXTMENU.canvas.svg.y - store.model.JOINT.store["1"].y;
        events.emit("CenterOfMass");
        store.ui.CONTEXTMENU.canvas.reset();
    }

    const handleSaveModel = () => {
        storeUtils.saveModelString("modelString");
        store.ui.CONTEXTMENU.fileButton.reset();
        store.output.addMessage("Model saved.");
        events.emit("Debug");
    }

    const handleNewModel = () => {
        storeUtils.newModel();
        store.ui.CONTEXTMENU.fileButton.reset();
    }

    const handleExportModel = () => {
        storeUtils.exportModel();
        store.ui.CONTEXTMENU.fileButton.reset();
    }

    const handleImportModel = () => {
        storeUtils.importModel();
        store.ui.CONTEXTMENU.fileButton.reset();
    }

    const handleClearOutput = () => {
        storeUtils.clearOutput();
        store.ui.CONTEXTMENU.fileButton.reset();
    }

    return (
        <>
            <style>{`
            #context-menu-group {
                position: absolute;
                width: 100%;
                height: 100dvh;
                background-color: none;
                pointer-events: none;
            }
            .context-menu-icon {
                font-size: 0.9em;
                margin-right: 1em;
            }
            #reference-image-input {
                padding: 0;
                width: 100%;
                appearance: none;
                display: none;
            }
            .context-menu > div > label {
                background-color: lime;
                flex-grow: 1;
            }
        `}</style>
            <div id="context-menu-group">
                {/* Canvas context menu */}
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.canvas}>
                    <div onClick={() => handleCreateLink()}><span className="fi fi-sr-circle-nodes context-menu-icon"></span>Create link</div>
                    <span></span>
                    <div onClick={() => handleAddFrontWheel()}><span className="fi fi-sr-circle-dashed context-menu-icon"></span>Position front wheel</div>
                    <div onClick={() => handleAddRearWheel()}><span className="fi fi-sr-circle-dashed context-menu-icon"></span>Position rear wheel</div>
                    <div onClick={() => handlePositionShock()}><span className="fi fi-sr-waveform context-menu-icon"></span>Position shock</div>
                    <span></span>
                    <label htmlFor="reference-image-input">
                        <span className="fi fi-sr-picture context-menu-icon"></span>Upload blueprint
                        <input id="reference-image-input" type="file" accept="image/*" onInput={handleReferenceImageUpload} />
                    </label>
                    <div onClick={handleRemoveReferenceImage}><span className="fi fi-sr-picture context-menu-icon"></span>Remove blueprint</div>
                    <span></span>
                    <div onClick={handlePositionCOM}><span className="fi fi-sr-target context-menu-icon"></span>Position COM</div>
                </ContextMenu>

                {/* Toolbar file dropdown */}
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.fileButton}>
                    <div onClick={handleNewModel}>New</div>
                    <div onClick={handleSaveModel} onMouseLeave={() => closeBreakout(store.ui.CONTEXTMENU.viewButtonSaveBreakout)} onMouseEnter={(e) => openBreakout(e, store.ui.CONTEXTMENU.viewButtonSaveBreakout)}>Save</div>
                    <div onClick={handleExportModel}>Export</div>
                    <div onClick={handleImportModel}>Import</div>
                    <div onClick={handleClearOutput}>Clear output</div>
                </ContextMenu>

                {/* Toolbar view dropdown */}
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.viewButton}>
                    <div onClick={() => handleViewToggle("view_show-axis")}><span className="fi fi-sr-check context-menu-icon" style={{ opacity: preferences.getLocalStorage("view_show-axis") === "true" ? 1 : 0 }}></span>Show axis</div>
                    <div onClick={() => handleViewToggle("view_show-grid")}><span className="fi fi-sr-check context-menu-icon" style={{ opacity: preferences.getLocalStorage("view_show-grid") === "true" ? 1 : 0 }}></span>Show grid</div>
                    <div onClick={() => handleViewToggle("view_scale-link-width")}><span className="fi fi-sr-check context-menu-icon" style={{ opacity: preferences.getLocalStorage("view_scale-link-width") === "true" ? 1 : 0 }}></span>Scale link width</div>
                    <div onClick={() => handleReferenceImageToggle("view_show-reference-image")}><span className="fi fi-sr-check context-menu-icon" style={{ opacity: preferences.getLocalStorage("view_show-reference-image") === "true" ? 1 : 0 }}></span>Show reference image</div>
                    <div onClick={() => handleViewToggle("view_show-logs")}><span className="fi fi-sr-check context-menu-icon" style={{ opacity: preferences.getLocalStorage("view_show-logs") === "true" ? 1 : 0 }}></span>Show logs</div>
                    <span></span>
                    <menu>
                        <div><span className="fi fi-sr-ruler-triangle context-menu-icon"></span>Link width</div>
                        <Slider min={10} max={60} defaultValue={Number(preferences.getLocalStorage("view_link-width"))} localStorageKey={"view_link-width"}></Slider>
                    </menu>
                    <span></span>
                    <menu>
                        <div><span className="fi fi-sr-opacity context-menu-icon"></span>Link opacity</div>
                        <Slider min={0.1} max={0.9} defaultValue={Number(preferences.getLocalStorage("view_link-opacity"))} localStorageKey={"view_link-opacity"} decimals={1}></Slider>
                    </menu>
                    <span></span>
                    <menu>
                        <div><span className="fi fi-sr-opacity context-menu-icon"></span>Blueprint opacity</div>
                        <Slider min={0.1} max={0.9} defaultValue={Number(preferences.getLocalStorage("view_ref-image-opacity"))} localStorageKey={"view_ref-image-opacity"} decimals={1}></Slider>
                    </menu>
                </ContextMenu>
                <ContextMenu contextMenu={store.ui.CONTEXTMENU.geometry}>

                </ContextMenu>
            </div>
        </>

    )
};

export default ContextMenuGroup;