import { useEffect, useRef, useState } from "react";
import { style } from "../../config/style";
import Window from "./Window";
import Canvas from "../canvas/Canvas";
import Config from "../Config";
import { store } from "../../engine/store";
import ReferenceImageSetup from "../ReferenceImageSetup";
import { storeUtils } from "../../engine/storeUtils";
import { useUpdate } from "../../engine/useUpdate";
import Analysis from "../Analysis/Analysis";
import { events } from "../../engine/events";


const Workspace = () => {
    useUpdate("Workspace");
    
    const tabRefs = useRef(new Map());
    const selectedTabRef = useRef(null);
    const [windowState, setWindowState] = useState("design");

    const registerTabRef = (key) => (element) => {
        if (element) tabRefs.current.set(key, element);
        else tabRefs.current.delete(key);
    };
    
    useEffect(() => {
        selectedTabRef.current = tabRefs.current.get("design");
        selectedTabRef.current.classList.add("selected");
    }, [])
    
    const handleTabClick = (e, key) => {
        if (tabRefs.current.get(key) === selectedTabRef.current) return;
        selectedTabRef.current.classList.remove("selected");
        selectedTabRef.current = tabRefs.current.get(key);
        selectedTabRef.current.classList.add("selected");

        if (key === "model") {
            storeUtils.saveModelString("tempModelString");
        }
        if (key === "analysis") {
            storeUtils.saveModelString("tempModelString");
            store.ui.suspensionSliders.reset();
            store.flags.geometryLayer.analysisMode = true;
            events.emit("JointGroup");
        } else {
            store.flags.geometryLayer.analysisMode = false;
            events.emit("JointGroup");
        }

        setWindowState(key);
    };

    return (
        <>
            <style>{`
                #workspace {
                    position: relative;
                    width: 100%;
                    height: calc(100% - 5em);
                    background-color: ${style.css.color.grey2};
                    border: ${style.css.color.grey3} solid 0.1em;
                    box-sizing: border-box;
                }
                #workspace-header {
                    position: relative;
                    height: 2em;
                    display: flex;
                    width: 100%;
                    z-index: 1;
                }
                .workspace-tab {
                    height: 2em;
                    padding: 0em 0.5em;
                    background-color: ${style.css.color.grey1};
                    display: flex;
                    align-items: center;
                    border: ${style.css.color.grey3} solid 0.1em;
                    border-left: none;
                    border-top: none;
                    box-sizing: border-box;
                    white-space: nowrap;
                }
                .workspace-tab:hover {
                    color: white;
                    cursor: pointer;
                }
                .workspace-tab.selected {
                    background-color: ${style.css.color.grey2};
                    border-bottom: ${style.css.color.grey2} solid 0.1em;
                    color: ${style.css.color.orange};
                }
                .workspace-tab-icon {
                    font-size: 0.9em;
                    margin-right: 0.5em;
                }
                .workspace-tab-spacer {
                    display: block;
                    flex-grow: 1;
                    height: 2em;
                    width: 100%;
                    background-color: ${style.css.color.grey1};
                    border-bottom: ${style.css.color.grey3} solid 0.1em;
                    box-sizing: border-box;
                }
            `}</style>
            <div id="workspace">
                <div id="workspace-header">
                    <div
                        className="workspace-tab"
                        ref={registerTabRef("design")}
                        onClick={(e) => handleTabClick(e,"design")}
                        onContextMenu={(e) => e.preventDefault()}>
                            <i className="fi fi-sr-palette workspace-tab-icon"></i>Design
                    </div>
                    <div
                        className="workspace-tab"
                        ref={registerTabRef("model")}
                        onClick={(e) => handleTabClick(e,"model")}
                        onContextMenu={(e) => e.preventDefault()}>
                            <i className="fi fi-sr-model-cube-space workspace-tab-icon"></i>Configure
                    </div>
                    <div
                        className="workspace-tab"
                        ref={registerTabRef("analysis")}
                        onClick={(e) => handleTabClick(e,"analysis")}
                        onContextMenu={(e) => e.preventDefault()}>
                            <i className="fi fi-sr-curve-arrow workspace-tab-icon"></i>Analysis
                    </div>
                    <div className="workspace-tab"
                        ref={registerTabRef("reference-image")}
                        onClick={(e) => handleTabClick(e,"reference-image")}
                        onContextMenu={(e) => e.preventDefault()}>
                            <i className="fi fi-sr-blueprint workspace-tab-icon"></i>Blueprint
                    </div>
                    <div className="workspace-tab-spacer"></div>
                </div>
                <Window>
                    {windowState === "design" && <Canvas />}
                    {windowState === "model" && <Config />}
                    {windowState === "reference-image" && <ReferenceImageSetup />}
                    {windowState === "analysis" && <Analysis />}
                   
                </Window>
            </div>
        </>
    )
}

export default Workspace;