//Used an AI model Sonnet 4.6 @ claude.ai, due to time constraint.

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    ResponsiveContainer,
    Label,
    Tooltip
} from "recharts";

import { style } from "../../config/style";

console.warn = () => {}; // suppress warning spam

export default function MyGraph({
    data,
    xLabel,
    yLabel,
    tooltipXLabel = "Travel",
    tooltipYLabel = "Leverage",
    yDecimals = 2
}) {
    return (
        <>
            <style>{`
                .no-focus-chart *:focus {
                    outline: none !important;
                }
                .no-focus-chart [tabindex] {
                    outline: none !important;
                    pointer-events: none !important;
                }
            `}</style>

            <div className="no-focus-chart" style={{ width: "100%", height: "100%" }}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={data}
                        margin={{ top: 10, right: 20, bottom: 30, left: 40 }}
                    >
                        <CartesianGrid stroke="#444" />

                        <Tooltip
                            contentStyle={{
                                backgroundColor: style.css.color.grey1,
                                border: `1px solid ${style.css.color.grey3}`,
                                borderRadius: "4px",
                                fontSize: "0.8rem",
                                color: style.css.color.grey5
                            }}
                            formatter={(value, name) => {
                                if (name === "y") {
                                    return [value.toFixed(yDecimals), tooltipYLabel];
                                }
                                return [value.toFixed(0), tooltipXLabel];
                            }}
                            labelFormatter={(label) =>
                                `${tooltipXLabel}: ${label.toFixed()} mm`
                            }
                        />

                        <XAxis
                            dataKey="x"
                            type="number"
                            domain={['dataMin', 'dataMax']}
                            tickFormatter={(v) => Math.round(v)}
                        >
                            {xLabel && (
                                <Label
                                    value={xLabel}
                                    position="bottom"
                                    offset={10}
                                    fill={style.css.color.grey4}
                                    textAnchor="middle"
                                    fontSize={12}
                                />
                            )}
                        </XAxis>

                        <YAxis
                            type="number"
                            domain={['dataMin', 'dataMax']}
                            tickFormatter={(v) => v.toFixed(yDecimals)}
                        >
                            {yLabel && (
                                <Label
                                    value={yLabel}
                                    angle={-90}
                                    position="insideLeft"
                                    fill={style.css.color.grey4}
                                    style={{ textAnchor: "middle" }}
                                    fontSize={12}
                                />
                            )}
                        </YAxis>

                        <Line
                            type="monotone"
                            dataKey="y"
                            stroke={style.css.color.orange}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 4 }}
                            isAnimationActive={false}
                            connectNulls={true}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </>
    );
}
