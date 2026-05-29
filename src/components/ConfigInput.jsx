import { useEffect, useRef, useState } from "react";
import { style } from "../config/style";
import { store } from "../engine/store";
import { events } from "../engine/events";
import { useUpdate } from "../engine/useUpdate";
import { preferences } from "../config/preferences";

const ConfigInput = ({ maxLength, type, inputMode, label, id, unit, pattern, min, max, configRef, children, valueFunction, signed, stopInitialDance}) => {
    useUpdate(id);

    const [flag, setFlag] = useState(false);
    const renderCount = useRef(0);

    const unitLength = unit.length;
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    const handleOnChange = (e) => {
        if (e.target.value[0] === ".") {
            e.target.value = e.target.value.slice(1);
        }
    }

    const handleOnBlur = (e) => {
        if (min) {
            if (Number(min) > Number(e.target.value) && e.target.value.length > 0) {
                e.target.value = min;
                danceInput();
            }
        }
        if (max) {
            if (Number(max) < Number(e.target.value) && e.target.value.length > 0) {
                e.target.value = max;
                danceInput();
            }
        }
        e.target.value = e.target.value.replace(/,/g, ".").replace(/^\.+|[\.-]+$/g, "");
        if (valueFunction) {
            valueFunction(id, e.target.value);
        } else {
            if (type === "checkbox") return;
            localStorage.setItem(id, e.target.value);
        }
    }

    const handleOnKeyDown = (e) => {
        if (inputMode !== "decimal") return;

        let key = e.key;
        const value = e.target.value;
        const valid = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '-', ','];
        const action = ["Backspace", "Shift", "ArrowLeft", "ArrowRight", "Tab"];

        if (action.includes(key)) return;
        if (!valid.includes(key)) {
            e.preventDefault();
            return;
        }

        if (key === ",") key = ".";

        const hasMinus = value.startsWith("-");
        const hasDot = value.includes(".");

        if (key === "-") {
            if (value.length !== 0 || !signed) e.preventDefault();
            return;
        }

        if (key === ".") {
            if (hasDot || value.length === 0) {
                e.preventDefault();
                return;
            }
        }

        let allowedLength =
            maxLength +
            (hasMinus ? 1 : 0) +
            (hasDot ? 2 : 0);

        if (key === "." && !hasDot) {
            allowedLength += 2;
        }

        if (value.length >= allowedLength) {
            e.preventDefault();
            return;
        }

        if (e.key === ",") {
            e.preventDefault();
            const pos = e.target.selectionStart;
            e.target.value = value.slice(0, pos) + "." + value.slice(pos);
            e.target.setSelectionRange(pos + 1, pos + 1);
        }
    };

    const handleOnClick = (e) => {
        if (inputMode === "dropdown") {
            store.ui.CONTEXTMENU.resetAll();
            children.props.contextMenu.anchor = { x: 5, y: 10 };
            children.props.contextMenu.active = true;
            children.props.contextMenu.containerRef = configRef;
            events.emit(children.props.contextMenu.emitKey);
            events.emit(`config-${label}`);
        }
        if (type === "checkbox") {
            localStorage.setItem(id, e.target.checked);
        }
    }

    const handleLocalClick = (e) => {
        e.stopcontextmenureset = true;
    }

    const assignInputRef = (el) => {
        if (inputRef.current) {
            inputRef.current.removeEventListener("click", handleLocalClick);
        }
        if (el) {
            el.addEventListener("click", handleLocalClick);
        }
        inputRef.current = el;
    };

    useEffect(() => {
        if (!inputRef.current) return;
        if (type === "checkbox") {
            inputRef.current.checked = localStorage.getItem(id) === "true";
        } else {
            inputRef.current.value = preferences.getLocalStorage(id) ?? "";
        }
        if (inputMode === "dropdown" && children?.props?.contextMenu?.selectedValue) {
            inputRef.current.value = children.props.contextMenu.selectedValue;
        }
    }, []);

    const danceInput = () => {
        if (!wrapperRef.current) return;
        wrapperRef.current.style.transition = "none";
        wrapperRef.current.style.opacity = 0;
        setTimeout(() => {
            if (!wrapperRef.current) return;
            wrapperRef.current.style.transition = "opacity 1s ease";
            wrapperRef.current.style.opacity = 1;
        }, 50);
    };

    useEffect(() => {
        renderCount.current += 1;
        if (stopInitialDance) return;
        if (renderCount.current > 3) {
            danceInput();
        }
    }, [flag]);

    return (
        <>
            <style>{`
                .input-wrapper-${id}.text, .input-wrapper-${id}.number {
                    padding: 0.5rem;
                    border: ${style.css.color.grey3} ${inputMode === "readonly" ? "dashed" : "solid"} 0.08rem;
                    border-radius: 0.5rem;
                    position: relative;
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    margin: 0.5rem 0.2rem;
                    flex: 1 1 1px;
                    min-width: calc(${unitLength + maxLength + 1}ch + 2rem);
                    max-width: fit-content;
                    transition: opacity 1s ease;
                }

                .input-wrapper-${id}.checkbox {
                    padding: 0.5rem;
                    border: ${style.css.color.grey3} ${inputMode === "readonly" ? "dashed" : "solid"} 0.08rem;
                    border-radius: 0.5rem;
                    position: relative;
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    justify-content: center;
                    margin: 0.5rem 0.2rem;
                    flex: 1 1 1px;
                    min-width: calc(${maxLength + unitLength + 1}ch) + 2rem;
                    max-width: fit-content;
                }

                .input-wrapper-${id} input:focus {
                    outline: none;
                    box-shadow: none;
                }

                .input-wrapper-${id} .input-text, .input-wrapper-${id} .input-number {
                    appearance: none;
                    border: none;
                    background: none;
                    font-size: 1rem;
                    flex: 1 1 auto;
                    min-width: 0;
                    max-width: 10ch;
                    color: ${inputMode === "readonly" ? style.css.color.grey5 : style.css.color.orange}
                }

                .input-wrapper-${id} .input-checkbox {
                    border: none;
                    background: none;
                    appearance: none;
                    WebkitAppearance: none;
                    MozAppearance: none;
                    min-height: 0.8rem;
                    min-width: 0.8rem;
                    color: ${style.css.color.orange};
                    border-radius: 0.5rem;
                    cursor: pointer;
                    border: ${style.css.color.orange} solid 0.1rem;
                }

                .input-checkbox:checked {
                    background-color: ${style.css.color.orange};
                }

                .input-wrapper-${id} input::invalid {
                    color: red!important;
                }

                .input-wrapper-${id} .label {
                    white-space: nowrap!important;
                    position: absolute;
                    top: -0.5rem;
                    left: 0.5rem;  
                    font-size: 0.8rem;
                    pointer-events: none;
                    z-index: 0;
                }

                .input-wrapper-${id} .label-stroke {
                    color: transparent;
                    -webkit-text-stroke: 0.5rem ${style.css.color.grey2};
                    z-index: 0;
                }

                .input-wrapper-${id} .unit {
                    margin-left: 1ch;
                    white-space: nowrap;
                    font-size: 0.8rem;
                }
            `}</style>

            <div className={`input-wrapper-${id} ${type}`} ref={wrapperRef}>
                <input ref={assignInputRef} readOnly={inputMode === "dropdown" || inputMode === "readonly" ? "readonly" : ""} autoComplete="off" name={id} className={`input-${type}`} inputMode={inputMode} type={type} pattern={pattern} min={min} max={max} onChange={handleOnChange} onBlur={handleOnBlur} onKeyDown={handleOnKeyDown} onClick={handleOnClick} />
                {children}
                <div className="label label-stroke">{label}</div>
                <div className="label">{label}</div>
                {unitLength > 0 && <div className="unit">{unit}</div>}
            </div>
        </>
    );
};

export default ConfigInput;