import { style } from "../config/style";

const Footer = () => {
    return (
        <>
            <style>{`
                #footer {
                    position: relative;
                    width: 100%;
                    height: 2.5em;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    color: ${style.css.color.grey4};
                }
            `}</style>
            <div id="footer">
                2026 © Roberts Pičukans
            </div>
        </>
    )
}

export default Footer;