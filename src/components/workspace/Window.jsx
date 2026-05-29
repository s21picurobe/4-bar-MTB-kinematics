const Window = ({ children }) => {
    return (
        <>
            <style>{`
                #workspace-window {
                    position: relative;
                    height: calc(100% - 2em);
                    width: 100%;
                }
            `}</style>
            <div id="workspace-window">
                { children }
            </div>
        </>
    )
}

export default Window;