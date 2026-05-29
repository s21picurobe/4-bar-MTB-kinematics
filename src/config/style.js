export const style = {
    svg: {
        fill: {
                joint: {
                    default: "rgb(255, 255, 255)",
                    selected: "rgb(255, 255, 255)",
                    brake: "rgb(93, 234, 83)"
                },
                link: {
                    default: "rgb(86, 83, 234)",
                    selected: "rgb(234, 83, 204)",
                    anchored: "rgb(234, 214, 83)",
                    brake: "rgb(93, 234, 83)",
                    geo: "rgb(234, 83, 83)"
                }
        },
        stroke: {
            color: {
                joint: {
                    default: "rgb(0,0,0)",
                    selected: "rgb(0,0,0)",
                    brake: "rgb(0,0,0)"
                },
                link: {
                    default: "rgb(4, 0, 235)",
                    selected: "rgb(230, 0, 184)",
                    anchored: "rgb(227, 197, 0)",
                    brake: "rgb(15, 227, 0)",
                    geo: "rgb(0,0,0)",
                }
            },
            width: {
                joint: {
                    default: 1,
                    selected: 1,
                    brake: 1
                },
                link: {
                    default: 1,
                    selected: 1,
                    anchored: 1,
                    brake: 1,
                    geo: 1,
                }
            }
        }
    },
    css: {
        color: {
            grey1: "rgb(24,24,24)",
            grey2: "rgb(31,31,31)",
            grey3: "rgb(58, 58, 58)",
            grey4: "rgb(162,162,162)",
            grey5: "rgb(214, 214, 214)",
            orange: "rgb(250, 175, 64)",
            red: "rgb(250, 64, 64)",
        }
    }
}