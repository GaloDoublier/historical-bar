"use client";
import { blend, compose, profiles, type Acting } from "../chat/motion";
import { useEffect, useRef, useState } from "react";
import { preparePuppet, type PhotoFrame } from "./renderer";
import { smoothSpeech } from "./audio-math";
import { blinkAt, type Emotion } from "./expressions";
import type { PuppetRigV1 } from "./rig";

export function Portrait({ image, rig, acting, cutout=false, legacyFrame, opening=0, emotion="neutral", autoBlink=false, closed=false, speechOpening, blinkInterval=rig.blinkInterval }: { image: Blob; acting?:Acting; cutout?: boolean; legacyFrame?:PhotoFrame; rig: PuppetRigV1; opening?: number; emotion?: Emotion; autoBlink?: boolean; closed?: boolean; speechOpening?: (now:number)=>number; blinkInterval?: number }) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const prepared=useRef<ReturnType<typeof preparePuppet> | null>(null);
  const controls=useRef({opening,emotion,acting,autoBlink,closed,speechOpening,blinkInterval});
  const [error,setError]=useState("");
  useEffect(()=>{controls.current={opening,emotion,acting,autoBlink,closed,speechOpening,blinkInterval};},[opening,emotion,acting,autoBlink,closed,speechOpening,blinkInterval]);
  useEffect(() => {
    let active=true,raf=0,last=0,elapsed=0,surprise=0,anger=0,speechJaw=0;
    let from=profiles.NEUTRAL,base=from,target=from,since=0;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const url=URL.createObjectURL(image),img=new Image();
    function tick(now:number) {
      if(!active)return;
      const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
      if(!document.hidden)elapsed+=dt;
      const c=controls.current,alpha=1-Math.exp(-dt/.13);
      surprise+=(Number(c.emotion==="surprise")-surprise)*alpha;
      anger+=(Number(c.emotion==="anger")-anger)*alpha;
      if(surprise<.001)surprise=0;if(anger<.001)anger=0;
      const blink=c.closed?1:c.autoBlink&&!reduced.matches?blinkAt(elapsed,c.blinkInterval):0;
      const speech=!reduced.matches && c.speechOpening;
      speechJaw=speech?smoothSpeech(speechJaw,speech(now),dt):0;
      const mouth=speech?speechJaw:c.opening;
      if(canvas.current && c.acting){
        const next=profiles[c.acting.emotion];
        if(target!==next){from=base;target=next;since=now;}
        base=blend(from,target,reduced.matches?1:Math.min(1,(now-since)/210));
        const frame=compose(base,c.acting.action,now,reduced.matches,blink,mouth);
        canvas.current.style.transform=frame.transform;
        prepared.current?.draw(canvas.current,frame.mouth,{...frame,surprise:0,anger:0});
      }else if(canvas.current)prepared.current?.draw(canvas.current,mouth,{blink,surprise,anger});
      raf=requestAnimationFrame(tick);
    }
    img.onload=()=>{if(!active)return;prepared.current=preparePuppet(img,rig,cutout,legacyFrame);raf=requestAnimationFrame(tick);};
    img.onerror=()=>{if(active)setError("No se pudo mostrar el retrato.");};img.src=url;
    return ()=>{active=false;cancelAnimationFrame(raf);URL.revokeObjectURL(url);prepared.current=null;};
  },[image,rig,cutout,legacyFrame]);
  return <>{error&&<p role="alert">{error}</p>}<canvas ref={canvas} className="puppet-portrait" aria-label="Retrato fotográfico con mandíbula, párpados y cejas animados" /></>;
}
