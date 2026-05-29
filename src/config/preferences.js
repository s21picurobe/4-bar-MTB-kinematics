export const preferences = {
    steps: {
        angle: 15,
        distance: 5
    },

    localStorageDefaults: {
        "view_show-axis": "true",
        "view_show-grid": "true",
        "view_show-reference-image": "false",
        "view_scale-link-stroke": "true",
        "view_show-logs": "false",
        "view_link-width": "40",
        "view_stroke-size": "1",
        "view_link-opacity": "0.5",
        "view_base-scale": "5000",
        "view_ref-image-opacity": "0.5",

        "config_rim-D-F": "622",
        "config_rim-D-R": "622",
        "config_drivetrain-beltdrive": "false",

        "behaviour_onconfigchange-rotate": "false",
        "behaviour_steps-angle": "15",
        "behaviour_steps-distance": "100",

        "reference-image_CS": "400",
    },

    getLocalStorage(name) {
        if (localStorage.getItem(name)) return localStorage.getItem(name);
        if (this.localStorageDefaults[name]) return (this.localStorageDefaults[name]);
        return null;
    },
}