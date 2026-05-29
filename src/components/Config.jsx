import { useRef } from "react";
import { style } from "../config/style";
import ConfigInput from "./ConfigInput";
import { useUpdate } from "../engine/useUpdate";
import ContextMenu from "./ContextMenus/ContextMenu";
import { store } from "../engine/store";
import { events } from "../engine/events";
import { storeUtils } from "../engine/storeUtils";

export default function Config() {
    useUpdate("Config");

    const configRef = useRef(null);

    const handleDropdownClick = (e, contextMenu, emitKey) => {
        contextMenu.reset();
        const value = e.target.innerHTML === "-" ? "" : e.target.innerHTML;
        localStorage.setItem(emitKey, value);
        e.target.parentElement.parentElement.firstChild.value = value;
        if (emitKey === "rim_d_f") {
            storeUtils.updateDerivativeConfig();
            store.model.wheels.f.rimDiameter = Number(value);
        }
        if (emitKey === "rim_d_r") {
            storeUtils.updateDerivativeConfig();
            store.model.wheels.r.rimDiameter = Number(value);
        }

    }

    return (
        <>
            <style>{`
                #config {
                    position: relative;
                    width: calc(100%);
                    height: calc(100% - 0.5rem);
                    padding-top: 0.5rem;
                    display: flex;
                    flex-wrap: wrap;
                    overflow-y: auto;
                    position: relative;
                    align-items: flex-start;
                    justify-content: flex-start;
                    align-content: flex-start;
                }
                .config-section {
                    position: relative;
                    min-width: fit-content;
                    max-width: 100%;
                    height: fit-content;
                    display: flex;
                    flex: 1 1 auto;
                    flex-wrap: wrap;
                    padding: 0.5rem;
                    padding-bottom: 0.2rem;
                    margin: 0.5rem;
                    background-color: ${style.css.color.grey2};
                    border: ${style.css.color.grey3} solid 0.08rem;
                    border-radius: 0.5rem;
                }
                .config-section > .label {
                    margin-bottom: 0.5rem;
                    width: 100%;
                    position: relative;
                    padding: 0em 0.2em;
                    color: ${style.css.color.orange};
                    background-color: ${style.css.color.grey2};
                }
                #gradient-top {
                    position: absolute;
                    top: 0rem;
                    width: 100%;
                    height: 1.5rem;
                    background: linear-gradient(180deg,rgb(31,31,31) 0%, rgba(31, 31, 31, 0) 100%);
                    z-index: 1;
                }
                #gradient-bottom {
                    position: absolute;
                    bottom: 0rem;
                    width: 100%;
                    height: 1.5rem;
                    background: linear-gradient(0deg,rgb(31,31,31) 0%, rgba(31, 31, 31, 0) 100%);
                    z-index: 1;
                }
            `}</style>
            <div id="gradient-top"></div>
            <div id="gradient-bottom"></div>
            <div id="config" ref={configRef}>
                <div className="config-section">
                    <div className="label">Fork</div>
                    <ConfigInput id="config_fork-ATC" valueFunction={storeUtils.saveConfigForkAtc} label="ATC" unit="mm" maxLength={3} min={400} max={700} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_fork-travel" valueFunction={storeUtils.saveConfigForkTravel} label="Travel" unit="mm" maxLength={3} min={80} max={300} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_fork-offset"valueFunction={storeUtils.saveConfigForkOffset} label="Offset" unit="mm" maxLength={2} min={30} max={100} type="text" inputMode="decimal"/>
                </div>
                <div className="config-section">
                    <div className="label">Shock</div>
                    <ConfigInput id="config_shock-ETE" valueFunction={storeUtils.saveConfigShockETE} label="ETE" unit="mm" maxLength={3} min={140} max={275} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_shock-stroke" valueFunction={storeUtils.saveConfigShockStroke} label="Stroke" unit="mm" min={35} max={105} maxLength={3} type="text" inputMode="decimal"/>
                </div>
                <div className="config-section">
                    <div className="label">Wheelsize</div>
                    <ConfigInput id="config_rim-D-F" valueFunction={storeUtils.saveConfigRimDF} configRef={configRef} label="Rim diameter F" unit="mm" maxLength={3} type="text" inputMode="dropdown" keepcontextmenuopen="true" defaultValue="622">
                        <ContextMenu contextMenu={store.ui.CONTEXTMENU.rimDiameterF}>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterF, "config_rim-D-F")}>622</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterF, "config_rim-D-F")}>584</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterF, "config_rim-D-F")}>559</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterF, "config_rim-D-F")}>507</div>
                        </ContextMenu>
                    </ConfigInput>
                    <ConfigInput id="config_rim-D-R" valueFunction={storeUtils.saveConfigRimDR} configRef={configRef} label="Rim diameter R" unit="mm" maxLength={3} type="text" inputMode="dropdown" keepcontextmenuopen="true">
                        <ContextMenu contextMenu={store.ui.CONTEXTMENU.rimDiameterR}>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterR, "config_rim-D-R")}>622</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterR, "config_rim-D-R")}>584</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterR, "config_rim-D-R")}>559</div>
                            <div onClick={(e) => handleDropdownClick(e, store.ui.CONTEXTMENU.rimDiameterR, "config_rim-D-R")}>507</div>
                        </ContextMenu>
                    </ConfigInput>
                    <ConfigInput id="config_tyre-H-F" label="Tyre height F" unit="mm" maxLength={2} min={20} max={70} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_tyre-H-R" label="Tyre height R" unit="mm" maxLength={2} min={20} max={70} type="text" inputMode="decimal"/>
                </div>
                <div className="config-section">
                    <div className="label">Drivetrain</div>
                    <ConfigInput id="config_drivetrain-ring-size" label="Ring" unit="teeth" maxLength={2} min={9} max={100} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_drivetrain-sprocket-size" label="Sprocket" unit="teeth" maxLength={2} min={9} max={100} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_drivetrain-upper-idler-size" label="Upper idler" unit="teeth" maxLength={2} min={9} max={100} type="text" inputMode="decimal"/>
                    <ConfigInput id="config_drivetrain-beltdrive" label="" unit="Beltdrive" maxLength={1} type="checkbox" />
                </div>
            </div>
        </>
    );
}
