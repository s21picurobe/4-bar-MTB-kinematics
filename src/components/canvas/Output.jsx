import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { style } from "../../config/style";
import { storeUtils } from "../../engine/storeUtils";
import { mathUtils } from "../../engine/mathUtils";

const Output = () => {
    useUpdate(`Output`);

    const jointStore = store.model.JOINT.store;

    const canvasX  = store.mouse.canvas.x;
    const canvasY  = store.mouse.canvas.y;
    const onCanvas = store.mouse.onCanvas;
    const obscured = store.mouse.obscured;

    const ax = jointStore["2"].x;
    const ay = jointStore["2"].y;
    const bx = jointStore["3"].x;
    const by = jointStore["3"].y;
    const px = jointStore["1"].x;
    const py = jointStore["1"].y;
    
    const ht1x = jointStore["4"].x;
    const ht1y = jointStore["4"].y;
    const ht2x = jointStore["5"].x;
    const ht2y = jointStore["5"].y;

    const st = store.model.LINK.store[store.model.geo.ST.linkId];
    const hta = store.model.susp.fork.angle;

    const cursorScale = window.devicePixelRatio;

    const analysisMode = store.flags.geometryLayer.analysisMode;

    return (
        <>
            <style>{`
                #debug {
              
                    position: absolute;
                    pointer-events: none;
                    font-size: ${14 / cursorScale}px;
                    bottom: 0;
                    left: 0;
                    padding: ${7 / cursorScale}px;
                    margin: ${7 / cursorScale}px;
                    border-radius: 5px;
                }

                .debug-row {
                    display: grid;
                    grid-template-columns: 6ch 10ch auto;
                    white-space: pre;
                }

                .debug-col-label {
                    text-align: left;
                }

                .debug-col-value {
                    text-align: right;
                }

                .debug-col-unit {
                    text-align: left;
                    padding-left: 0.5ch;
                }

                #debug span {
                    text-shadow:
                        -1px -1px 0 ${style.css.color.grey2},
                         1px -1px 0 ${style.css.color.grey2},
                        -1px  1px 0 ${style.css.color.grey2},
                         1px  1px 0 ${style.css.color.grey2};
                }
                #debug .fi {
                    font-size: 0.8em;
                }
            `}</style>

            <div id="debug">
                {hta &&
                    <div className="debug-row">
                        <span className="debug-col-label">HTA</span>
                        <span className="debug-col-value">
                            {store.model.susp.fork.angle.toFixed(1)}
                        </span>
                        <span className="debug-col-unit">°</span>
                    </div>
                }
                {ht1x && ht1y && ht2x && ht2y && !analysisMode &&
                    <div className="debug-row">
                        <span className="debug-col-label">HTL</span>
                        <span className="debug-col-value">
                            {Math.hypot(ht1x - ht2x, ht1y - ht2y).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {st &&
                    <div className="debug-row">
                        <span className="debug-col-label">STA</span>
                        <span className="debug-col-value">
                            {mathUtils.angleFromPointsUndirected(
                                {x: jointStore[st.jointIds[0]].x, y:jointStore[st.jointIds[0]].y},
                                {x: jointStore[st.jointIds[1]].x, y:jointStore[st.jointIds[1]].y}
                            ).deg.toFixed(1)}
                        </span>
                        <span className="debug-col-unit">°</span>
                    </div>
                }
                {ht2x !== null && px !== null &&
                    <div className="debug-row">
                        <span className="debug-col-label">RCH</span>
                        <span className="debug-col-value">
                            {Math.abs(px - ht2x).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {ht2y !== null && py !== null &&
                    <div className="debug-row">
                        <span className="debug-col-label">STK</span>
                        <span className="debug-col-value">
                            {Math.abs(py - ht2y).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {bx != null && by != null && px != null && py != null &&
                    <div className="debug-row">
                        <span className="debug-col-label">CS</span>
                        <span className="debug-col-value">
                            {storeUtils.distance(bx, by, px, py).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {ax != null && ay != null && px != null && py != null &&
                    <div className="debug-row">
                        <span className="debug-col-label">FC</span>
                        <span className="debug-col-value">
                            {storeUtils.distance(ax, ay, px, py).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {ax != null && bx != null &&
                    <div className="debug-row">
                        <span className="debug-col-label">WB</span>
                        <span className="debug-col-value">
                            {(ax - bx).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {ax != null && ay != null && bx != null && by != null && px != null && py != null &&
                    <div className="debug-row">
                        <span className="debug-col-label">⟂ BB<i className="fi fi-sr-arrow-alt-down"></i></span>
                        <span className="debug-col-value">
                            {storeUtils.calculateBBDrop(ax, ay, bx, by, px, py).toFixed(1)}
                        </span>
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {py != null &&
                    <div className="debug-row">
                        <span className="debug-col-label">ℓ BB <i className="fi fi-sr-arrow-alt-up"></i></span>
                        {!analysisMode && <span className="debug-col-value">{-py.toFixed(1)}</span>}
                        {analysisMode && <span className="debug-col-value">{(-py + jointStore["3"].y + store.model.wheels.r.rimDiameter / 2 + store.model.wheels.r.tyreHeight).toFixed(1)}</span>}
                        <span className="debug-col-unit">mm</span>
                    </div>
                }
                {!analysisMode && <br/>}
                {!analysisMode && <div className="debug-row">
                    <span className="debug-col-label">𝑥</span>
                    <span className="debug-col-value">
                        {onCanvas && !obscured ? canvasX.toFixed(1) : "N/A"}
                    </span>
                    <span className="debug-col-unit">mm</span>
                </div>}
                {!analysisMode && <div className="debug-row">
                    <span className="debug-col-label">𝑦</span>
                    <span className="debug-col-value">
                        {onCanvas && !obscured ? canvasY.toFixed(1) : "N/A"}
                    </span>
                    <span className="debug-col-unit">mm</span>
                </div>}

            </div>
        </>
    );
};

export default Output;