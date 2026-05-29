import React, { useEffect } from "react";
import { store } from "../../engine/store";
import Joint from "./Joint";
import { useUpdate } from "../../engine/useUpdate";

const JointGroup = () => {
    useUpdate("JointGroup");

    useEffect(() => {

    })

    return (
        <g>
            
            {Object.entries(store.model.JOINT.store).map(([id]) => {
                return  <Joint key={String(id)} id={id} />;
            })}
        </g>
    );
};

export default React.memo(JointGroup);