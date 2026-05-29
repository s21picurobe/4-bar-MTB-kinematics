import { useEffect, useRef } from "react";
import { style } from "../../config/style";
import { store } from "../../engine/store";
import { events } from "../../engine/events";
import { useUpdate } from "../../engine/useUpdate";

const Toolbar = () => {
    useUpdate("Toolbar");
    const fileButtonRef = useRef(null);
    const viewButtonRef = useRef(null);
    const fileContextMenu = store.ui.CONTEXTMENU.fileButton;
    const viewContextMenu = store.ui.CONTEXTMENU.viewButton;

    const analysisMode = store.flags.geometryLayer.analysisMode;

    const handleContextmenuClick = (e, buttonName) => {
        if (buttonName === "fileButton") {
            if (!store.ui.CONTEXTMENU.fileButton.active) e.stopPropagation();
            if (analysisMode) return;
            store.ui.CONTEXTMENU.resetAll();
            const rect = fileButtonRef.current.getBoundingClientRect(); 
            const x = rect.x;
            const y = rect.y + rect.height;
            store.ui.CONTEXTMENU.fileButton.anchor = { x: x, y: y };
            store.ui.CONTEXTMENU.fileButton.active = true;
            events.emit("ContextMenu_FileButton");
        }
        else if (buttonName === "viewButton") {
            if (!store.ui.CONTEXTMENU.viewButton.active) e.stopPropagation();
            store.ui.CONTEXTMENU.resetAll();
            const rect = viewButtonRef.current.getBoundingClientRect(); 
            const x = rect.x;
            const y = rect.y + rect.height;
            store.ui.CONTEXTMENU.viewButton.anchor = { x: x, y: y };
            store.ui.CONTEXTMENU.viewButton.active = true;
            events.emit("ContextMenu_ViewButton");
        }
        events.emit("Toolbar");
    }

    useEffect(() => {

    },[])

    return (
        <>
            <style>{`
                #toolbar {
                    position: relative;
                    width: 100%;
                    height: 2.5em;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                #toolbar-left {
                    display: flex;
                }
                #toolbar-right {
                    display: flex;
                }
                #logo {
                    margin-left: 0.5em;
                    height: 1.5em;
                    margin-right: 1em;
                
                }
                .toolbar-button {
                    margin: 0em 0.2em;
                    padding: 0.2em 0.5em;
                    border-radius: 0.5em;
                }
                .toolbar-button:hover {
                    background-color: ${style.css.color.grey3};
                    color: white!important;
                    cursor: pointer;
                }
                #toolbar-file-button {
                    background-color: ${fileContextMenu.active ? style.css.color.grey3 : "none"};
                }
                #toolbar-view-button {
                    background-color: ${viewContextMenu.active ? style.css.color.grey3 : "none"};
                }
                #toolbar-right .toolbar-button {
                    outline: ${style.css.color.grey3} solid 0.1em; 
                }
                .toolbar-icon {
                    font-size: 0.9em;
                    margin-right: 0.5em;
                }
            `}</style>
            <div id="toolbar">
                <div id="toolbar-left">
                    <img id="logo" src="/logo.png"/>
                    <div className="toolbar-button" id="toolbar-file-button" ref={fileButtonRef} onClick={(e) => handleContextmenuClick(e, "fileButton")}>File</div>
                    <div className="toolbar-button" id="toolbar-view-button" ref={viewButtonRef} onClick={(e) => handleContextmenuClick(e, "viewButton")}>View</div>
                </div>
                <div id="toolbar-right">
                    <div className="toolbar-button" onClick={() => window.open('https://drive.google.com/drive/folders/1deBalNzXwXOjkuk3-5gXEg5A8RC9Mf-1?usp=sharing', '_blank', 'noopener,noreferrer')}><i className="fi fi-sr-books toolbar-icon"></i>Library</div>
                </div>
            </div>
        </>
    )
}

export default Toolbar;