import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useUpdate } from "../../engine/useUpdate";
import { style } from "../../config/style";
import { events } from "../../engine/events";
import { store } from "../../engine/store";

const ContextMenu = ({ contextMenu, children }) => {
  useUpdate(contextMenu.emitKey);

  const anchor = contextMenu.anchor;
  const active = contextMenu.active;
  const container = contextMenu.containerRef?.current;

  const contextMenuRef = useRef(null);
  contextMenu.ref = contextMenuRef;
  const [top, setTop] = useState({ top: "0px", left: "0px" });

  const handleGlobalClick = (e) => {
    if (e.stopcontextmenureset) return;
    contextMenu.reset();
    events.emit(contextMenu.emitKey);
  };

  const handleLocalClick = (e) => {
    e.stopcontextmenureset = true;
  };

  const handleGlobalMouseDown = (e) => {
    if (e.stopcontextmenureset) return;
    contextMenu.reset();
    events.emit(contextMenu.emitKey);
  };

  const handleLocalMouseDown = (e) => {
    e.stopcontextmenureset = true;
  };

  const handleResize = (e) => {
    contextMenu.reset();
    events.emit(contextMenu.emitKey);
  };

  const handleMouseEnter = () => {
    store.mouse.obscured = true;
    events.emit("Output");
  }

  const handleMouseLeave = () => {
    store.mouse.obscured = false;
    events.emit("Output");
  }

  useLayoutEffect(() => {
    if (!contextMenuRef.current) return;

    const menu = contextMenuRef.current;
    const menuRect = menu.getBoundingClientRect();
    const containerRect = container?.getBoundingClientRect();
    const parentRect = contextMenu.parent?.getBoundingClientRect();
    const fontSize = parseFloat(getComputedStyle(menu).fontSize);

    let x = anchor.x;
    let y = anchor.y;

    if (containerRect) {
      if (contextMenu.parent) {
        if (parentRect.y + menuRect.height - 0.55 * fontSize > containerRect.height + containerRect.top) {
          y -= menuRect.height - parentRect.height - 1.1 * fontSize;
        }
        if (parentRect.x + parentRect.width + menuRect.width > containerRect.width) {
          x -= (menuRect.width + parentRect.width);
        }
      } else {
        if (y + menuRect.height > containerRect.height + containerRect.top) {
          y -= menuRect.height;
        }
        if (x + menuRect.width > containerRect.width) {
          x -= menuRect.width;
        }
      }
    }
    setTop({ top: `${y}px`, left: `${x}px`, marginTop: contextMenu.parent ? '-0.55em' : `0em` });
  }, [anchor, active]);

  useEffect(() => {
    contextMenu.ref = contextMenuRef;
    window.addEventListener("click", handleGlobalClick);
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousedown", handleGlobalMouseDown);
    if (contextMenuRef.current) {
      contextMenuRef.current.addEventListener("click", handleLocalClick);
      contextMenuRef.current.addEventListener("mousedown", handleLocalMouseDown);
    }
    return () => {
      window.removeEventListener("click", handleGlobalClick);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousedown", handleGlobalMouseDown);
      if (contextMenuRef.current) {
        contextMenuRef.current.removeEventListener("click", handleLocalClick);
        contextMenuRef.current.removeEventListener("mousedown", handleLocalMouseDown);
      }
    }
  }, [anchor, active])

  if (!active) return;

  return (

    <>
      <style>{`
          .context-menu {
            position: absolute;
            display: flex;
            flex-direction: column;
            background-color: ${style.css.color.grey1};
            padding: 0.5em;
            box-sizing: border-box;
            border: ${style.css.color.grey3} solid 0.1em;
            z-index: 2;
            border-radius: 0.5em;
            box-shadow: 3px 3px 15px 0px #00000056;
            pointer-events: all;
          }
          .context-menu > div, label {
            position: relative;
            margin: 0em -0.5em;
            padding: 0.25em 1em;
            cursor: pointer;
          }
          .context-menu > div:hover, label:hover {
            background-color: ${style.css.color.grey3};
            color: white;
          }
          .context-menu > span {
            position: relative;
            margin: 0.25em -0.5em;
            height: 0.05em;
            background-color: ${style.css.color.grey3};
            whitespace: no-wrap;
          }
          .context-menu > menu {
            all: unset;
            position: relative;
            margin: 0em -0.5em;
            padding: 0.25em 1em;
          }
          .context-menu input {
            appearance: none;
            border: none;
            border-radius: 0.5em;
            background-color: ${style.css.color.grey2};
            color: ${style.css.color.grey5};
            width: 10ch;
            font-size: 0.9em;
            border: ${style.css.color.grey3} solid 0.1em;
            padding: 0.5em;
          }
          .context-menu input:focus {
            outline: none;
          }
          .context-menu .input-group {
            display: flex;
          }
          .context-menu .input-group:hover {
            cursor: default!important;
            background-color: ${style.css.color.grey1};
          }
          .context-menu button {
            background-color: ${style.css.color.grey1};
            border-radius: 0.5em;
            font-size: 0.9em;
            padding: 0.5em;
            color: ${style.css.color.grey5};
            border: ${style.css.color.grey3} solid 0.1em;
            margin: 0.25em 0.5em 0em 0.5em;
            cursor: pointer;
          }
          .context-menu button:hover {
            background-color: ${style.css.color.grey3};
            color: white;
          }
        `}</style>
      <nav className="context-menu" ref={contextMenuRef} style={top} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        {contextMenu.remoteChildren ? contextMenu.remoteChildren : children}
      </nav>
    </>

  )
};

export default ContextMenu;