import { useRef } from "react";
import Toolbar from "./components/toolbar/Toolbar";
import Workspace from "./components/workspace/Workspace";
import Footer from "./components/Footer";
import ContextMenuGroup from "./components/ContextMenus/ContextMenuGroup";
import { style } from "./config/style";
import { preferences } from "./config/preferences";
import { store } from "./engine/store";
import { useUpdate } from "./engine/useUpdate";
import { storeUtils } from "./engine/storeUtils";
import { dbUtils } from "./engine/dbUtils";

function App() {
  useUpdate("App");

  const workspaceRef = useRef(null);
  const firstRender = useRef(true);

  if (firstRender.current) {
    storeUtils.saveModelString("baseModelString", false); //saves empty model string in local storage;
    if (localStorage.getItem("importedModelString")) {
      storeUtils.loadModel("importedModelString");
      localStorage.removeItem("importedModelString");
      store.output.addMessage("Model imported.");
    } else {
      storeUtils.loadModel("modelString");
    }
  }

  firstRender.current = false;

  return (
    <>
      <style>{`
        #root {
          background-color: ${style.css.color.grey1};
          color: ${style.css.color.grey5};
        }
      `}</style>
      <Toolbar />
      <Workspace ref={workspaceRef} />
      <Footer />
      <ContextMenuGroup></ContextMenuGroup>
    </>
  )
}

export default App
