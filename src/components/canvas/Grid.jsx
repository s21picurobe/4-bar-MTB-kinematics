import { style } from "../../config/style";
import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import { storeUtils } from "../../engine/storeUtils";
import { preferences } from "../../config/preferences";


const BASE_SCALE = Number(preferences.getLocalStorage("view_base-scale"));

function niceNumber(value, roundUp) {
    const exponent = Math.floor(Math.log10(value));
    const fraction = value / Math.pow(10, exponent);

    let niceFraction;
    if (roundUp) {
        if (fraction <= 1) niceFraction = 1;
        else if (fraction <= 2) niceFraction = 2;
        else if (fraction <= 5) niceFraction = 5;
        else niceFraction = 10;
    } else {
        if (fraction < 1) niceFraction = 1;
        else if (fraction < 2) niceFraction = 2;
        else if (fraction < 5) niceFraction = 5;
        else niceFraction = 10;
    }

    return niceFraction * Math.pow(10, exponent);
}

function niceGrid(min, max, spacing) {
    const niceMin = Math.floor(min / spacing) * spacing;
    const niceMax = Math.ceil(max / spacing) * spacing;

    const ticks = [];
    for (let v = niceMin; v <= niceMax + spacing * 0.5; v += spacing) {
        ticks.push(Number(v.toFixed(10)));
    }
    return ticks;
}

const Grid = () => {
    useUpdate(`Grid`); // render trigger

    const scale = store.canvas.scale;
    const offsetX = store.canvas.offset.x;
    const offsetY = store.canvas.offset.y;
    const width = store.canvas.width;
    const height = store.canvas.height;

    const cursorScale = window.devicePixelRatio;

    // Compute vBox
    let vBoxWidth = 0;
    let vBoxHeight = 0;

    if (width && height) {
        vBoxWidth = BASE_SCALE * scale;
        vBoxHeight = vBoxWidth * (height / width);
    }

    // Compute grid ranges
    let majorX = [], majorY = [], minorX = [], minorY = [];
    let minX = 0, maxX = 0, minY = 0, maxY = 0;

    if (vBoxWidth && vBoxHeight) {
        const majorSpacing = niceNumber(Math.max(vBoxWidth, vBoxHeight) / 14, true);
        const minorSpacing = majorSpacing / 5;

        minX = offsetX - vBoxWidth / 2;
        maxX = offsetX + vBoxWidth / 2;
        minY = offsetY - vBoxHeight / 2;
        maxY = offsetY + vBoxHeight / 2;

        majorX = niceGrid(minX, maxX, majorSpacing);
        majorY = niceGrid(minY, maxY, majorSpacing);
        minorX = niceGrid(minX, maxX, minorSpacing);
        minorY = niceGrid(minY, maxY, minorSpacing);
    }

    const showYAxis = minX <= 0 && 0 <= maxX;
    const showXAxis = minY <= 0 && 0 <= maxY;

    return (
        preferences.getLocalStorage("view_show-grid") === "true" && (
        <g opacity={0.6}>
            {/* Minor grid */}
            <g stroke={style.css.color.grey3} strokeWidth={0.5} opacity={0.5}>
                {minorX.map(x => (
                    <line
                        key={`min-x-${x}`}
                        x1={x}
                        y1={minY}
                        x2={x}
                        y2={maxY}
                        vectorEffect="non-scaling-stroke"
                    />
                ))}
                {minorY.map(y => (
                    <line
                        key={`min-y-${y}`}
                        x1={minX}
                        y1={y}
                        x2={maxX}
                        y2={y}
                        vectorEffect="non-scaling-stroke"
                    />
                ))}
            </g>

            {/* Major grid + labels */}
            <g stroke={style.css.color.grey3} strokeWidth={1}>
                {majorX.map(x => (
                    <g key={`maj-x-${x}`}>
                        <line
                            x1={x}
                            y1={minY}
                            x2={x}
                            y2={maxY}
                            vectorEffect="non-scaling-stroke"
                        />
                        {preferences.getLocalStorage("view_show-axis") === "true" && <text
                            x={x}
                            y={0}
                            dx={10 * scale}
                            dy={10 * scale}
                            textAnchor="left"
                            dominantBaseline="hanging"
                            fontSize={14 / cursorScale * (BASE_SCALE / window.innerWidth) *  scale + "px"}
                            stroke="none"
                            fill={style.css.color.grey4}
                        >
                            {x}
                        </text>}
                    </g>
                ))}

                {majorY.map(y => (
                    <g key={`maj-y-${y}`}>
                        <line
                            x1={minX}
                            y1={y}
                            x2={maxX}
                            y2={y}
                            vectorEffect="non-scaling-stroke"
                        />
                        {preferences.getLocalStorage("view_show-axis") === "true" && y !== 0 && <text
                            x={0}
                            y={y}
                            dx={40 / cursorScale * scale}
                            dy={-24 / cursorScale * scale}
                            textAnchor="left"
                            dominantBaseline="hanging"
                            fontSize={14 / cursorScale * (BASE_SCALE / window.innerWidth) * scale + "px"}
                            stroke="none"
                            fill={style.css.color.grey4}
                        >
                            {y}
                        </text>}
                    </g>
                ))}
            </g>

            {/* Axes */}
            {preferences.getLocalStorage("view_show-axis") === "true" &&
            <g stroke={style.css.color.grey5} strokeWidth={1}>
                {showYAxis && (
                    <line
                        x1={0}
                        y1={minY}
                        x2={0}
                        y2={maxY}
                        vectorEffect="non-scaling-stroke"
                    />
                )}
                {showXAxis && (
                    <line
                        x1={minX}
                        y1={0}
                        x2={maxX}
                        y2={0}
                        vectorEffect="non-scaling-stroke"
                    />
                )}
            </g>}
        </g>)
    );
};

export default Grid;