//Used an AI model Sonnet 4.6 @ claude.ai, due to time constraint.

import { useUpdate } from "../../engine/useUpdate";
import Chart from "./Chart";
import { store } from "../../engine/store";

const ChainGrowth = () => {
    useUpdate("ChainGrowth");

    const getData = () => {
        const lookup = store.ui.suspensionSliders.strokeTravelLookup;
        if (!lookup || lookup.length < 2) return [];
        if (lookup[0].chainGrowth === undefined) return [];
        return lookup.map(entry => ({ x: entry.travel, y: entry.chainGrowth ?? 0 }));
    };

    const data = getData();

    return (
        <>
            <style>{`
                .chart-container {
                    width: calc(100% - 2em);
                    height: 40vh;
                    min-height: 150px;
                    display: block;
                    position: relative;
                    padding: 2em 2em 0em 0em;
                    box-sizing: border-box;
                }
            `}</style>
            <div className="chart-container">
                <Chart
                    key={data.length}
                    data={data}
                    xLabel="Rear Wheel Travel (mm)"
                    yLabel="Chain Growth (mm)"
                    tooltipXLabel="Travel"
                    tooltipYLabel="Chain Growth"
                />
            </div>
        </>
    );
};

export default ChainGrowth;