"use client";

import { useMemo, useRef } from "react";
import { centeredFace, moveFace, photoPoint, resizeFace, resizeRotated } from "./crop";
import { Portrait } from "./portrait";
import { clamp, faceOutline, newRig, type Point, type PortraitCrop } from "./rig";

type Props = {
  image: Blob;
  portrait: { width: number; height: number };
  value: PortraitCrop;
  onChange: (crop: PortraitCrop) => void;
};

export function FaceCrop({ image, portrait, value, onChange }: Props) {
  const original = useMemo(() => newRig(portrait.width, portrait.height), [portrait.width, portrait.height]);
  const start = useRef<{origin:Point; crop:PortraitCrop; corner:string} | null>(null);
  const angle=value.angle??0;
  const aspect=portrait.width/portrait.height;
  const transform=`translate(${(value.x+value.width/2)*1000} ${(value.y+value.height/2)*1000}) scale(${1/aspect} 1) rotate(${angle}) scale(${aspect*value.width} ${value.height}) translate(-500 -500)`;
  function position(event: React.PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) };
  }
  return <div className="face-crop">
    <div className="crop-photo" style={{ width: `min(100%, ${460 * portrait.width / portrait.height}px)`, aspectRatio: `${portrait.width}/${portrait.height}` }}>
      <Portrait image={image} rig={original} />
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" tabIndex={0} role="group" aria-label="Seleccionar la cara de la foto" aria-describedby="crop-instructions"
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId);
          start.current = {origin:position(event),crop:value,corner:(event.target as Element).getAttribute("data-corner")??""};
        }}
        onPointerMove={event => {
          if(!start.current)return;
          const {origin,crop,corner}=start.current;
          const point=position(event);
          const dx=point.x-origin.x,dy=point.y-origin.y;
          onChange(corner?resizeRotated(crop,corner,dx,dy,portrait):moveFace(crop,dx,dy));
        }}
        onPointerUp={() => {start.current=null;}}
        onPointerCancel={() => { start.current = null; }} onLostPointerCapture={() => { start.current = null; }}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          const dx = event.key === 'ArrowRight' ? .01 : event.key === 'ArrowLeft' ? -.01 : 0;
          const dy = event.key === 'ArrowDown' ? .01 : event.key === 'ArrowUp' ? -.01 : 0;
          onChange(event.shiftKey ? resizeFace(value,"se",dx,dy) : moveFace(value,dx,dy));
        }}>
        <mask id="face-shade">
          <rect width="1000" height="1000" fill="white"/>
          <path transform={transform} d={faceOutline} fill="black"/>
        </mask>
        <rect width="1000" height="1000" mask="url(#face-shade)" fill="#080604" opacity=".7"/>
        <g transform={transform} stroke="#ffdf9e" fill="none">
          <path d={faceOutline} strokeWidth="2" vectorEffect="non-scaling-stroke"/>
          <path d="M500 15V985 M80 480H920 M300 775H700" strokeDasharray="6 5" vectorEffect="non-scaling-stroke"/>
          <path d="M190 480Q295 395 400 480Q295 545 190 480Z M600 480Q705 395 810 480Q705 545 600 480Z" vectorEffect="non-scaling-stroke"/>
        </g>
        {["nw","ne","sw","se"].map(corner=>{
          const grip=photoPoint(value,{x:corner.includes("w") ? .08 : .92,y:corner.includes("n") ? .08 : .92},portrait);
          return (
          <circle key={corner} data-corner={corner}
            cx={1000*grip.x} cy={1000*grip.y}
            r="20" fill="#ffda93" stroke="#422a16" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
          );
        })}
      </svg>
    </div>
    <label className="field">Giro de la plantilla · {angle}°
      <input aria-label="Giro de la plantilla" type="range" min="-180" max="180" step=".5"
        value={angle} onChange={e=>onChange({...value,angle:e.target.valueAsNumber})}/>
    </label>
    <p className="help" id="crop-instructions">Arrastrá la plantilla para moverla o los puntos para ajustar el tamaño. También podés usar las flechas y Mayús + flechas.</p>
    <div className="button-row">
      <button type="button" className="quiet-button" onClick={() => onChange({...value,angle:0})}>Enderezar</button>
      <button type="button" className="quiet-button" onClick={() => onChange(centeredFace(portrait))}>Centrar plantilla</button>
    </div>
  </div>;
}
