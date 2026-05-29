import { store } from "../../engine/store";
import { useUpdate } from "../../engine/useUpdate";
import Link from "./Link";
import React from "react";

const LinkGroup = () => {
    useUpdate("LinkGroup");

    const linkOrder = store.model.LINK.linkOrder;

    return (
        <g>
            {linkOrder.map(id => {
                const link = store.model.LINK.store[id];
                if (!link) return null; // safety
                return <Link key={String(id)} id={String(id)} />;
            })}
        </g>
    );
};

export default React.memo(LinkGroup);
