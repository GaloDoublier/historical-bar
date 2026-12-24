"use client";
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { PortraitGuide } from "./portrait-guide";
import { ToolIcon } from "./tool-icon";
import { Portrait } from "./portrait";
import { historyReducer } from "./editor-history";
import { emotionLabels, type Emotion } from "./expressions";
import { clamp, normalizeRig, regionLabels, rigErrors, validPolygon, type Point, type PuppetRigV1, type RegionName } from "./rig";
import { centeredFace, cropRig, fullPortrait, validCrop } from "./crop";
import { FaceCrop } from "./face-crop";

const steps = [
  { region: "jaw", label: "Mandíbula", title: "Mandíbula", help: "Empezá en la comisura izquierda, pasá bajo el labio superior y llegá a la comisura derecha. Seguí por el mentón hasta rodearlo." },
  { region: "rightEye", label: "Ojo derecho", title: "Ojo derecho", help: "Rodeá el ojo a la derecha de la imagen, sin incluir la ceja." },
  { region: "leftEye", label: "Ojo izquierdo", title: "Ojo izquierdo", help: "Rodeá el ojo a la izquierda de la imagen, siguiendo los párpados." },
  { region: "rightBrow", label: "Ceja derecha", title: "Ceja derecha", help: "Rodeá sólo la ceja a la derecha de la imagen." },
  { region: "leftBrow", label: "Ceja izquierda", title: "Ceja izquierda", help: "Rodeá sólo la ceja a la izquierda de la imagen." },
] as const;

type Props = { image: Blob; initial: PuppetRigV1; onConfirm: (rig:PuppetRigV1)=>void; onCancel:()=>void };
type Tool = "insert" | "hand" | "select";
export function PuppetEditor({image,initial,onConfirm,onCancel}:Props) {
  const dialog=useRef<HTMLDialogElement>(null), viewport=useRef<HTMLDivElement>(null);
  const [history,dispatch]=useReducer(historyReducer,{past:[],present:structuredClone(initial),future:[]});
  const rig=history.present;
  const [step,setStep]=useState(0);
  const region: RegionName = steps[Math.min(4, Math.max(0, step - 1))].region;
  const [crop,setCrop]=useState(initial.crop??(initial.regions.jaw.length?fullPortrait:centeredFace(initial.portrait)));
  const [viewportSize,setViewportSize]=useState({width:600,height:460});
  const stepHeading=useRef<HTMLHeadingElement>(null);
  const [tool,setTool]=useState<Tool>("insert");
  const [selected,setSelected]=useState<number|null>(null);
  const [zoom,setZoom]=useState(1),[opening,setOpening]=useState(0);
  const [emotion,setEmotion]=useState<Emotion>("neutral");
  const [blink,setBlink]=useState(false);
  const [attempted,setAttempted]=useState(false),[panning,setPanning]=useState(false);
  const errorBox=useRef<HTMLDivElement>(null);
  const errors=rigErrors(rig);
  const normalized=normalizeRig(rig);
  const cropValid=validCrop(crop,rig.portrait);
  const fitted=step===0&&cropValid?cropRig(rig,crop):null;
  const excluded=fitted ? (Object.keys(rig.regions) as RegionName[])
    .filter(key=>rig.regions[key].length&&!fitted.regions[key].length)
    .map(key=>regionLabels[key]) : [];
  const frame=rig.crop??fullPortrait;
  const aspect=rig.portrait.width*frame.width/(rig.portrait.height*frame.height);
  const photoWidth=Math.min(viewportSize.width,viewportSize.height*aspect)*zoom;
  function complete(key:RegionName) { return validPolygon(normalized.regions[key])&&(key!=="jaw"||normalized.regions.jaw.length>=rig.lipPoints+2); }
  const chapter = step < 2 ? step : step < 6 ? 2 : 3;
  const regionError = errors.find(message => message.startsWith(regionLabels[region]));
  const currentError = step === 0 || step === 6 ? errors[0] : regionError;
  const toolHelp = tool === "insert" ? "Tocá la foto para agregar puntos al contorno."
    : tool === "hand" ? "Arrastrá la foto para moverte con el zoom."
    : "Elegí un punto y arrastralo para ajustar el contorno.";
  const scrollArea = useRef<HTMLDivElement>(null);
  function go(next:number) {
    if(step===0&&next>0) {
      if(!fitted)return;
      const previous=rig.crop??fullPortrait;
      if(!rig.crop || crop.angle!==previous.angle || Object.keys(crop).some(key=>crop[key as keyof typeof crop]!==previous[key as keyof typeof crop])) {
        edit(fitted);
        changeZoom(1);
      }
    }
    if(next===0 && step!==0)setCrop(rig.crop??fullPortrait);
    setStep(next); setSelected(null); endGesture();
    requestAnimationFrame(()=>{stepHeading.current?.focus({preventScroll:true});scrollArea.current?.scrollTo({top:0});});
  }
  function next() {
    go(step+1);
  }
  function confirm() {
    if (!errors.length) { onConfirm(normalizeRig(rig)); return; }
    setAttempted(true);
    const firstInvalid = steps.findIndex(item => !complete(item.region));
    go(firstInvalid >= 0 ? firstInvalid + 1 : 0);
    requestAnimationFrame(() => errorBox.current?.focus());
  }
  function endGesture() { drag.current=null;pan.current=null;setPanning(false); }
  const drag=useRef<{index:number;record:boolean}|null>(null);
  const pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const zoomRef=useRef(1);
  const anchor=useRef<{x:number;y:number;left:number;top:number;ratio:number}|null>(null);
  const points=rig.regions[region];
  function edit(value:PuppetRigV1,record=true) { dispatch({type:"edit",value,record}); }
  function undo() { dispatch({type:"undo"});setSelected(null); }
  function redo() { dispatch({type:"redo"});setSelected(null); }
  function changeZoom(next:number,x?:number,y?:number) {
    const v=viewport.current;if(!v)return;
    const value=clamp(next,1,6),r=v.getBoundingClientRect();
    anchor.current={x:x??r.width/2,y:y??r.height/2,left:v.scrollLeft,top:v.scrollTop,ratio:value/zoomRef.current};
    zoomRef.current=value;setZoom(value);
  }
  useLayoutEffect(()=>{
    const a=anchor.current,v=viewport.current;
    if(a&&v){v.scrollLeft=(a.left+a.x)*a.ratio-a.x;v.scrollTop=(a.top+a.y)*a.ratio-a.y;anchor.current=null;}
  },[zoom]);
  useEffect(()=> {
    const d=dialog.current!,previous=document.activeElement as HTMLElement;d.showModal();
    const v=viewport.current!;
    const wheel=(e:WheelEvent)=>{
      if(!e.ctrlKey)return;e.preventDefault();
      const rect=v.getBoundingClientRect(),value=clamp(zoomRef.current*Math.exp(-e.deltaY*.002),1,6);
      anchor.current={x:e.clientX-rect.left,y:e.clientY-rect.top,left:v.scrollLeft,top:v.scrollTop,ratio:value/zoomRef.current};
      zoomRef.current=value;setZoom(value);
    };
    v.addEventListener("wheel",wheel,{passive:false});
    return ()=>{v.removeEventListener("wheel",wheel);d.close();previous?.focus();};
  },[]);
  useEffect(()=>{
    const v=viewport.current!;
    const observer=new ResizeObserver(()=>{
      if(v.clientWidth && v.clientHeight) setViewportSize({width:v.clientWidth,height:v.clientHeight});
    });
    observer.observe(v);return()=>observer.disconnect();
  },[]);
  function updatePoint(index:number,p:Point,record=true) {
    edit({...rig,regions:{...rig.regions,[region]:points.map((point,i)=>i===index?p:point)}},record);
  }
  function remove() {
    if(selected===null||!points[selected])return;
    edit({...rig,regions:{...rig.regions,[region]:points.filter((_,i)=>i!==selected)}});setSelected(null);
  }
  function position(event:React.PointerEvent<SVGSVGElement>):Point {
    const rect=event.currentTarget.getBoundingClientRect();
    return {x:clamp((event.clientX-rect.left)/rect.width),y:clamp((event.clientY-rect.top)/rect.height)};
  }
  function keyDown(e:React.KeyboardEvent) {
    const target=e.target as HTMLElement;
    if(target.matches("input,textarea,select,[contenteditable=true]"))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();if(e.shiftKey)redo();else undo();}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();redo();}
    else if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();remove();}
  }
  return <dialog className="puppet-dialog western-editor" ref={dialog} onKeyDown={keyDown} onCancel={e=>{e.preventDefault();onCancel();}} aria-labelledby="editor-title">
    <header className="editor-heading"><h2 id="editor-title">Configurar rostro</h2><button type="button" className="quiet-button" onClick={onCancel} aria-label="Cerrar editor">Cerrar ×</button></header>
    <div className="editor-body" ref={scrollArea}>
      <nav className="editor-stepper" aria-label="Etapas del retrato"><ol>
        {["Encuadre", "Mandíbula", "Ojos y cejas", "Probar"].map((label, index) => (
          <li key={label}><button aria-current={chapter === index ? "step" : undefined}
            onClick={() => go([0, 1, 2, 6][index])}><span>{index + 1}</span>{label}</button></li>
        ))}
      </ol></nav>
      {attempted && currentError && <div ref={errorBox} role="alert" tabIndex={-1} className="error-message">
        {currentError}</div>}
      <section className="guide-workspace" hidden={step === 6}>
        {chapter === 2 && <div className="region-picker" aria-label="Región de la imagen">
          {steps.slice(1).map((item, index) => <button key={item.region} aria-pressed={step === index + 2}
            onClick={() => go(index + 2)}>{complete(item.region) ? "✓ " : ""}{item.label}</button>)}
        </div>}
        <div className="step-intro">
          <div><h3 ref={step < 6 ? stepHeading : undefined} tabIndex={-1}>{step === 0 ? "Encuadrá la cara" : steps[Math.min(step - 1, 4)].title}</h3>
          <p className="help">{step === 0 ? "Alineá los ojos con la guía y dejá el mentón dentro de la plantilla." : steps[Math.min(step - 1, 4)].help}</p>
          {step === 1 && rig.lipPoints !== 3 && <p className="help">Marcá {rig.lipPoints} puntos entre las comisuras antes de seguir por el mentón.</p>}</div>
          {step > 0 && <PortraitGuide region={region} />}
        </div>
        {step === 0 && <><FaceCrop image={image} portrait={rig.portrait} value={crop} onChange={setCrop}/>
          {excluded.length>0 && <p className="error-message" role="status">Si usás este encuadre, tendrás que volver a marcar {excluded.join(", ")}. Ajustá el giro o el tamaño para conservar las guías.</p>}
          {!cropValid && <p className="error-message" role="status">Seleccioná al menos 64 píxeles por lado.</p>}</>}
      <div hidden={step === 0}>
      <div className="button-row editor-tools" role="toolbar" aria-label="Herramientas de guías">
        {([['insert','Insertar puntos'],['hand','Mano'],['select','Seleccionar puntos']] as const).map(([value,label])=><button key={value} className="quiet-button icon-button" aria-label={label} title={label} aria-pressed={tool===value} onClick={()=>setTool(value)}><ToolIcon name={value}/></button>)}
        <button type="button" className="quiet-button icon-button" disabled={selected===null} onClick={remove} aria-label="Eliminar punto" title="Eliminar punto · Supr"><ToolIcon name="delete"/></button>
        <button className="quiet-button icon-button" disabled={!history.past.length} onClick={undo} aria-label="Deshacer" title="Deshacer · Ctrl+Z"><ToolIcon name="undo"/></button><button className="quiet-button icon-button" disabled={!history.future.length} onClick={redo} aria-label="Rehacer" title="Rehacer · Ctrl+Y"><ToolIcon name="redo"/></button>
      </div>
      <p className="help">{toolHelp}</p>
      <div className={`editor-viewport tool-${tool}${panning?" is-panning":""}`} ref={viewport}>
        <div className="editor-photo" style={{width:`${photoWidth}px`,aspectRatio:`${aspect}`}}>
          {step > 0 && step < 6 && <Portrait image={image} rig={rig}/>}
          <svg tabIndex={0} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Área de edición de guías" onPointerDown={e=>{
            if(e.button!==0&&e.button!==1)return;
            e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);
            if(e.button===1||tool==="hand") {setPanning(true);const v=viewport.current!;pan.current={x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop};return;}
            const p=position(e);
            const rect=e.currentTarget.getBoundingClientRect();
            const near=points.findIndex(q=>Math.hypot((p.x-q.x)*rect.width,(p.y-q.y)*rect.height)<14);
            if(tool==="select") {setSelected(near>=0?near:null);if(near>=0)drag.current={index:near,record:true};return;}
            if(near>=0) {setSelected(near);return;}
            // Insert near an existing edge in its order; otherwise append to the outline.
            let index=points.length,best=12;
            if(points.length>=3)points.forEach((a,i)=>{const b=points[(i+1)%points.length];const dx=(b.x-a.x)*rect.width,dy=(b.y-a.y)*rect.height;const t=clamp(((p.x-a.x)*rect.width*dx+(p.y-a.y)*rect.height*dy)/(dx*dx+dy*dy||1));const distance=Math.hypot((p.x-a.x)*rect.width-t*dx,(p.y-a.y)*rect.height-t*dy);if(distance<best){best=distance;index=i+1;}});
            const next=[...points];next.splice(index,0,p);edit({...rig,regions:{...rig.regions,[region]:next}});setSelected(index);drag.current={index,record:false};
          }} onPointerMove={e=>{
            if(pan.current){const v=viewport.current!;v.scrollLeft=pan.current.left-(e.clientX-pan.current.x);v.scrollTop=pan.current.top-(e.clientY-pan.current.y);return;}
            if(!drag.current)return;const p=position(e),{index,record}=drag.current;
            updatePoint(index,p,record);
            drag.current.record=false;
          }} onPointerUp={endGesture} onPointerCancel={endGesture} onLostPointerCapture={endGesture} onAuxClick={e=>{if(e.button===1)e.preventDefault();}}>
            {(Object.keys(regionLabels) as RegionName[]).map(key=><polygon key={key} points={rig.regions[key].map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill={key===region?"#e3b46c22":"transparent"} stroke={key===region?"#ffd58b":"#9cb9b0"} strokeWidth="2" vectorEffect="non-scaling-stroke"/>)}
            {points.map((p,i)=><circle key={i} cx={p.x*1000} cy={p.y*1000} r={(i===selected?8:5)/zoom} stroke="#312a20" strokeWidth="1" vectorEffect="non-scaling-stroke" fill={i===selected?"#fff":"#e3b46c"}/>)}
          </svg>
        </div>
      </div>

      <p className="guide-status" role="status">
        {complete(region) ? "✓ Contorno listo" : `${points.length} ${points.length === 1 ? "punto" : "puntos"} · mínimo ${step === 1 ? rig.lipPoints + 2 : 3}`}
        {!complete(region) && points.length >= (step === 1 ? rig.lipPoints + 2 : 3) && " · Revisá que el contorno encierre un área sin cruces."}
      </p>
      <div className="zoom-tools">
        <label className="field">Zoom · {zoom.toFixed(1)}×<input aria-label="Zoom" type="range" min="1" max="6" step=".1" value={zoom} onChange={e=>changeZoom(+e.target.value)}/></label>
        <button className="quiet-button" onClick={()=>changeZoom(1)}>Ajustar a la vista</button>
      </div>
      </div>
    </section>
    {step === 6 && <section className="portrait-review" aria-labelledby="review-title">
      <h3 id="review-title" tabIndex={-1} ref={stepHeading}>Probá el retrato</h3>
      <Portrait cutout image={image} rig={rig} opening={opening} emotion={emotion} autoBlink={blink}/>
      <p className="help">Probá la boca y las expresiones antes de confirmar.</p>
      <label className="field">Apertura de la boca · {Math.round(opening*100)} %<input aria-label="Apertura manual" type="range" min="0" max="1" step=".01" value={opening} onChange={e=>setOpening(+e.target.value)}/></label>
      <div className="button-row">{Object.entries(emotionLabels).map(([key,label])=><button key={key} className="quiet-button" aria-pressed={emotion===key} onClick={()=>setEmotion(key as Emotion)}>{label}</button>)}</div>
      <label className="blink-toggle"><input type="checkbox" checked={blink} onChange={e=>setBlink(e.target.checked)}/> Parpadeo automático</label>
      <details className="advanced"><summary>Ajustes de movimiento</summary>
        <label className="field">Recorrido · {(rig.travel*100).toFixed(1)} % de la foto<input aria-label="Recorrido" type="range" min=".002" max=".08" step=".001" value={rig.travel} onChange={e=>edit({...rig,travel:+e.target.value})}/></label>
        <label className="field">Parpadeo cada {(rig.blinkInterval??4.6).toFixed(1)} s<input aria-label="Intervalo de parpadeo" type="range" min="1" max="12" step=".1" disabled={!blink} value={rig.blinkInterval??4.6} onChange={e=>edit({...rig,blinkInterval:+e.target.value})}/></label>
        <label className="field">Rotación · {rig.rotation}°<input type="range" min="-8" max="8" step=".5" value={rig.rotation} onChange={e=>edit({...rig,rotation:+e.target.value})}/></label>
      </details>
    </section>}</div>
    <footer className="editor-footer"><button className="quiet-button cancel" onClick={onCancel}>Cancelar</button><div className="button-row">
      {step>0&&<button className="quiet-button" onClick={()=>go(step-1)}>Anterior</button>}
      {step<6?<button className="action-link" disabled={step===0?!cropValid:!complete(region)} onClick={next}>{step===0?"Usar encuadre":step===5?"Probar retrato":"Siguiente"} →</button>:<button className="action-link" onClick={confirm}>Confirmar rostro</button>}
    </div></footer>
  </dialog>;
}
