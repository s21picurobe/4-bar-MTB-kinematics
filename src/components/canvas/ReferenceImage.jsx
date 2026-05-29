import { store } from "../../engine/store";
import React, { useEffect, useState, useRef } from "react";
import { useUpdate } from "../../engine/useUpdate";
import { dbUtils } from "../../engine/dbUtils";
import { events } from "../../engine/events";
import { preferences } from "../../config/preferences";

const ReferenceImage = () => {
    useUpdate("ReferenceImage");

    const [scale, setScale] = useState(1);
    const position = useRef(null);
    const showReferenceImage = preferences.getLocalStorage("view_show-reference-image") === "true";
    const opacity = Number(preferences.getLocalStorage("view_ref-image-opacity"));

    const getPixelDistance = () => {
        const bbX = Number(preferences.getLocalStorage("reference-image_bb-x"));
        const bbY = Number(preferences.getLocalStorage("reference-image_bb-y"));
        const raX = Number(preferences.getLocalStorage("reference-image_rear-axle-x"));
        const raY = Number(preferences.getLocalStorage("reference-image_rear-axle-y"));

        if (isNaN(bbX) || isNaN(bbY) || isNaN(raX) || isNaN(raY)) return null;

        const dx = raX - bbX;
        const dy = raY - bbY;

        return Math.sqrt(dx * dx + dy * dy);
    };

    const computeScaleFromCS = () => {
        const CS = Number(preferences.getLocalStorage("reference-image_CS"));
        const pixelDist = getPixelDistance();

        if (!CS || !pixelDist) return null;

        return CS / pixelDist;
    };

    useEffect(() => {
        if (!store.ui.referenceImage.url) {
            dbUtils.loadReferenceImage((url) => {
                store.ui.referenceImage.url = url;

                // temporary image to read natural size
                const img = new Image();
                img.src = url;

                img.onload = () => {
                    const width = img.naturalWidth;
                    const height = img.naturalHeight;

                    const newScale = computeScaleFromCS();
                    if (newScale) setScale(newScale);

                    // BB alignment
                    const bottomBracket = store.model.JOINT.store[1];
                    const imageBB = {
                        x: Number(preferences.getLocalStorage("reference-image_bb-x")),
                        y: Number(preferences.getLocalStorage("reference-image_bb-y"))
                    };
                    position.current = {
                        x: bottomBracket.x / newScale - imageBB.x,
                        y: bottomBracket.y / newScale - imageBB.y
                    }

                    events.emit("ReferenceImage");
                };
            });
        };

    }, []);

    useEffect(() => {
                // temporary image to read natural size
                const img = new Image();
                img.src = store.ui.referenceImage.url;;

                img.onload = () => {
                    const width = img.naturalWidth;
                    const height = img.naturalHeight;

                    const newScale = computeScaleFromCS();
                    if (newScale) setScale(newScale);

                    // BB alignment
                    const bottomBracket = store.model.JOINT.store[1];
                    const imageBB = {
                        x: Number(preferences.getLocalStorage("reference-image_bb-x")),
                        y: Number(preferences.getLocalStorage("reference-image_bb-y"))
                    };
                    position.current = {
                        x: bottomBracket.x / newScale - imageBB.x,
                        y: bottomBracket.y / newScale - imageBB.y
                    }

                    events.emit("ReferenceImage");
                }

    }, [store.model.JOINT.store[1].x, store.model.JOINT.store[1].y]);

    if (!showReferenceImage) return;
    if (position.current?.x === -Infinity) return;
    if (position.current?.y === -Infinity) return;

    return (
        <g transform={`scale(${scale})`} opacity={opacity}>
            <image
                href={store.ui.referenceImage.url ? store.ui.referenceImage.url : null}
                x={position.current?.x ? position.current.x : 0}
                y={position.current?.y ? position.current.y : 0}
                preserveAspectRatio="none"
            />
        </g>
    );
};

export default React.memo(ReferenceImage);
