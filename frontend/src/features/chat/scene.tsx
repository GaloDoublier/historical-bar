import type { Acting } from "./motion";
import { useMemo } from "react";
import { Portrait } from "@/features/puppet/portrait";
import type { Guest } from "@/features/characters/presets";
import { validRig } from "@/features/puppet/rig";

const root = "/assets/images/assets-conversacion/";
const bodies = {
  idle: "Escucha en luz ámbar tenue (1).jpg",
  speaking: "Maniquí calvo en salón ámbar-4.jpg",
  thinking: "Pensativo con whisky en el saloon.jpg",
  drinking: "Maniquí calvo bebiendo whisky en el saloon.jpg",
};
export type Pose = keyof typeof bodies;

import { framePortrait, type Fit } from "./framing";

export function Scene({character, pose, fit, blink, acting, speechOpening}:{
  character:Guest; pose:Pose; fit:Fit; blink:number; speechOpening?: (now:number)=>number; acting:Acting;
}) {
  const ready=useMemo(()=>validRig(character.rig),[character.rig]);
  const frame=useMemo(()=>!ready || character.rig.crop ? undefined : framePortrait(character.rig,{x:0,y:0,zoom:1}),[character.rig,ready]);
  return <div className="stage" aria-hidden="true">
    {Object.entries(bodies).map(([key,file])=><div key={key} className="plate"
      style={{backgroundImage:`url("${root}${file}")`,visibility:key===pose?"visible":"hidden"}}/>)}
    {ready && <div className="head" style={{transform:`translate(${fit.x}%,${fit.y}%) scale(${fit.zoom})`}}>
      <Portrait image={character.image} rig={character.rig} speechOpening={speechOpening}
        cutout legacyFrame={frame} acting={acting}
        autoBlink={blink>0} blinkInterval={blink}/>
    </div>}
    <svg viewBox="0 0 1536 1024" className="plate">
      {/* Both full-size arm plates have an almost black JPEG background (RGB 5,1,0).
          Key that background to transparency without moving or tracing the hand. */}
      <filter id="arm-key" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  51 0 0 0 -1.2"/>
      </filter>
      {(["thinking","drinking"] as const).map(key=>
        <image key={key} visibility={pose===key?"visible":"hidden"} filter="url(#arm-key)"
          href={root+"BRAZO - "+bodies[key].replace(".jpg"," (1).jpg")} width="1536" height="1024"/>
      )}
    </svg>
  </div>;
}
