import { useUpdate } from "../../engine/useUpdate";
import Chart from "./Chart";
import { store } from "../../engine/store";
import { Loess } from 'loess';

const LeverageRate = () => {
    useUpdate("LeverageRate");

    const getData = () => {
        const lookup = store.ui.suspensionSliders.strokeTravelLookup;
        if (!lookup || lookup.length < 2) return [];

        const raw = lookup.map(entry => ({ x: entry.travel, y: entry.leverageRate }));

        const WINDOW = 5;
        return raw.map((point, i) => {
            const start = Math.max(0, i - Math.floor(WINDOW / 2));
            const end = Math.min(raw.length - 1, i + Math.floor(WINDOW / 2));
            const slice = raw.slice(start, end + 1);
            const avg = slice.reduce((sum, p) => sum + p.y, 0) / slice.length;
            return { x: point.x, y: avg };
        });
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

                }
            `}</style>

            <div className="chart-container">
                <Chart
                    key={data.length}
                    data={data}
                    xLabel="Rear Wheel Travel (mm)"
                    yLabel="Leverage Rate"
                    tooltipXLabel="Travel"
                    tooltipYLabel="Rate"
                />
            </div>
        </>
    );
};


export default LeverageRate;
