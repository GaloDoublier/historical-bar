"use client";
import { Dashboard } from "./dashboard";
import { play } from "./timeline";
import { actions,type DialogueEvent,type Emotion } from "./catalog";
import type { SpeechMotion } from "./speech-motion";
import type { Active } from "./motion";
import { loadEmotion,saveEmotion } from "./history";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { chat, chatMode, getCharacter, type Guest as Character } from "@/features/characters/presets";
import { Scene, type Pose } from "./scene";
import "./room.css";
import { spanishVoices } from "./voices";
import { loadHistory, saveHistory } from "./history";

export function ConversationRoom({characterId}:{characterId:string}) {
  return <Room key={characterId} characterId={characterId}/>;
}
function Room({characterId}:{characterId:string}) {
  const [character,setCharacter]=useState<Character|null>();
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    getCharacter(characterId).then(saved=>{if(active)setCharacter(saved??null);})
      .catch(e=>{if(active){setError(e.message);setCharacter(null);}});
    return()=>{active=false;};
  },[characterId]);
  if(character) return <Table key={character.id} character={character}/>;
  return <main className="workshop-page">
    <Link href="/">← Volver al menú</Link>
    {character===undefined?<p role="status">Preparando tu mesa…</p>:<>
      <h1>El bar te espera</h1>
      <p role="alert">{error}</p>
    </>}
  </main>;
}

const labels={idle:"Escuchando",thinking:"Pensando…",drinking:"Bebiendo",speaking:"Respondiendo"};
function Table({character}:{character:Character}) {
  const [history,setHistory]=useState(()=>loadHistory(character.id));
  const [messages,setMessages]=useState(()=>[character.greeting,...history.map(entry=>entry.content)]);
  const [mode,setMode]=useState<"mock"|"gemini"|"unknown"|"checking">("checking");
  useEffect(()=>{
    let active=true;
    chatMode().then(value=>{if(active)setMode(value);})
      .catch(()=>{if(active)setMode("unknown");});
    return ()=>{active=false;};
  },[]);
  const [storageWarning,setStorageWarning]=useState("");
  const [input,setInput]=useState("");
  const [pose,setPose]=useState<Pose>("idle");
  const [speech,setSpeech]=useState<SpeechMotion>();
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [voice,setVoice]=useState("");
  const selectedVoice=voices.find(v=>v.voiceURI===voice)??voices[0];
  const [notice,setNotice]=useState("");
  const [settings,configure]=useState({pitch:0.7,rate:0.9,volume:1,drink:10,blink:3,x:0,y:0,zoom:1});
  const [emotion,setEmotion]=useState(()=>loadEmotion(character.id));
  const [action,setAction]=useState<Active|null>(null);
  const [source,setSource]=useState<"Diálogo"|"Manual"|"Automático"|null>(null);
  const [visible,reveal]=useState("");
  const run=useRef<AbortController|null>(null);
  const log=useRef<HTMLDivElement>(null);
  const thread=useRef<HTMLDivElement>(null);
  const follow=useRef(true);

  useEffect(()=>{
    const panel=log.current!;
    const observer=new ResizeObserver(()=>{
      if(follow.current)panel.scrollTop=panel.scrollHeight;
    });
    observer.observe(panel);
    observer.observe(thread.current!);
    return ()=>observer.disconnect();
  },[]);
  const busy=source!==null;
  const started=messages.length>1;

  useEffect(()=>{
    const synth=window.speechSynthesis;
    const refresh=()=>setVoices(spanishVoices(synth.getVoices()));
    if(synth){refresh();synth.addEventListener("voiceschanged",refresh);}
    return ()=>{
      run.current?.abort();
      synth?.removeEventListener("voiceschanged",refresh);

    };
  },[]);

  function changeEmotion(value:Emotion){
    setEmotion(value);
    if(!saveEmotion(character.id,value))setStorageWarning("No se pudo guardar la emoción.");
  }
  function finish(){
    run.current?.abort();
    run.current=null;
    setSource(null);
    setAction(null);
    setPose("idle");
    setSpeech(undefined);
    reveal("");
  }
  function stop(){
    if(pose==="thinking"){
      setInput(messages.at(-1)??"");
      setMessages(old=>old.slice(0,-1));
    }
    finish();
  }
  function perform(events:DialogueEvent[],controller:AbortController){
    const {pitch,rate,volume}=settings;
    void play(events,controller.signal,{
      emotion:changeEmotion,action:setAction,reveal,speaking:setSpeech,
      warning:()=>setNotice("No se pudo reproducir la voz. Probá con otra voz del navegador."),
    },{pitch,rate,volume,voice:selectedVoice??null},matchMedia("(prefers-reduced-motion: reduce)").matches)
      .finally(()=>{if(!controller.signal.aborted)finish();});
  }
  function preview(events:DialogueEvent[],automatic=false){
    if(run.current)return;
    const controller=new AbortController();
    run.current=controller;
    setSource(automatic?"Automático":"Manual");
    if(events.some(e=>e.type==="text")){setPose("speaking");setNotice("");}
    perform(events,controller);
  }
  const drink=useEffectEvent(()=>preview([{type:"action",value:"DRINK",mode:"blocking"}],true));
  useEffect(()=>{
    if(!started||busy||!settings.drink)return;
    const id=window.setTimeout(()=>drink(),settings.drink*1000);
    return ()=>clearTimeout(id);
  },[started,busy,settings.drink]);

  const confirmation=useRef<HTMLDialogElement>(null);
  function askToClear(){
    confirmation.current?.showModal();
  }
  function resetChat(){
    confirmation.current?.close();
    if(!saveHistory(character.id,[])){
      setStorageWarning("No se pudo borrar el historial del navegador.");
      return;
    }
    finish();
    setHistory([]);
    setMessages([character.greeting]);
    setPose("idle");
    setNotice("");
    setStorageWarning("");
    changeEmotion("NEUTRAL");
    follow.current=true;
  }

  function send(e:React.FormEvent){
    e.preventDefault();
    if(!input.trim()||run.current||mode==="checking")return;
    const controller=new AbortController();
    run.current=controller;
    setSource("Diálogo");
    const message=input.trim();

    follow.current=true;
    setMessages(old=>[...old,input.trim()]);
    setInput("");
    setNotice("");
    setPose("thinking");
    chat(character.id,[...messages,message],controller.signal,emotion).then(result=>{
      if(controller.signal.aborted)return;
      const updated: typeof history = [...history,
        {role:"user",content:message},
        {role:"assistant",content:result.reply,mode:result.mode},
      ];
      setMode(result.mode);
      setHistory(updated);
      setStorageWarning(saveHistory(character.id,updated)?"":"No se pudo guardar el historial en este navegador.");
      setMessages(old=>[...old,result.reply]);
      setPose("speaking");
      perform(result.events,controller);
    }).catch(error=>{
      if(controller.signal.aborted)return;
      setInput(message);
      setMessages(old=>old.slice(0,-1));
      setNotice(error instanceof Error && error.name==="Error" ? error.message : "No se pudo enviar el mensaje. Volvé a intentarlo.");
      finish();
    });

  }

  function range(key:keyof typeof settings,title:string,min:number,max:number,step:number,unit=""){
    return <label>{title} <output>{settings[key]}{unit}</output>
      <input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>{
        const value=e.target.valueAsNumber;
        configure(old=>({...old,[key]:value}));
        if(key==="drink"&&!value&&source==="Automático")finish();
      }}/>
    </label>;
  }

  const activity=action?.value==="DRINK"?"drinking":pose;
  return <main className="tavern">
    <Scene character={character} pose={activity} acting={{emotion,action}} fit={settings} blink={settings.blink} speechOpening={speech?.opening}/>
    <nav>
      <Link href="/">← Menú</Link>

      <button type="button" className="clear-history" disabled={!started&&emotion==="NEUTRAL"}
        aria-haspopup="dialog" onClick={askToClear}>Limpiar historial</button>
      <details>
        <summary>Ajustes</summary>
        <aside>
          <button type="button" disabled={!started&&emotion==="NEUTRAL"} onClick={askToClear}>Reiniciar conversación</button>
          <Dashboard emotion={emotion} change={changeEmotion} busy={busy} stop={stop}
            preview={source==="Manual"?visible:""} play={preview}
            status={[labels[activity],source,action&&actions[action.value].label].filter(Boolean).join(" · ")}/>
          <h2>Voz de prueba</h2>
          <select aria-label="Voz" disabled={!voices.length} value={selectedVoice?.voiceURI??""} onChange={e=>setVoice(e.target.value)}>
            {!voices.length&&<option value="">Español · sin voces disponibles</option>}
            {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
          </select>
          {range("pitch","Tono",0,2,.1)}
          {range("rate","Velocidad",.5,2,.1)}
          {range("volume","Volumen",0,1,.05)}
          <small>Se aplica al próximo mensaje.</small>
          <h2>Gestos</h2>
          {range("drink","Pausa entre tragos",0,60,1," s")}
          {range("blink","Parpadeo",0,12,.1," s")}
          <small>En cero se desactiva el gesto.</small>
          <h2>Encuadre temporal</h2>
          {range("zoom","Zoom",.85,1.35,.01)}
          {range("x","Horizontal",-15,15,1)}
          {range("y","Vertical",-10,10,1)}
          <Link href={`/characters/new?edit=${character.id}`}>Editar personaje →</Link>
        </aside>
      </details>
    </nav>
    <dialog ref={confirmation} className="clear-dialog" aria-labelledby="clear-title" aria-describedby="clear-description">
      <h2 id="clear-title">¿Limpiar el historial con {character.name}?</h2>
      <p id="clear-description">Se borrarán los mensajes de esta conversación en este navegador y el personaje volverá a su estado neutral. No se puede deshacer.</p>
      <div>
        <button type="button" onClick={()=>confirmation.current?.close()}>Cancelar</button>
        <button type="button" onClick={resetChat}>Sí, borrar</button>
      </div>
    </dialog>
    <section className="dialogue" aria-labelledby="speaker">
      <header>
        <h1 id="speaker" title={character.name}>{character.name}</h1>
        <span role="status" data-testid="character-state">{labels[activity]} · {mode==="gemini"?"Gemini configurado":mode==="mock"?"Demo sin IA":mode==="checking"?"Verificando modo…":"Modo desconocido"}</span>
      </header>
      {mode==="mock"&&<p className="mode-notice" role="alert">
        <strong>Sin conexión a Gemini.</strong> Las respuestas son pregrabadas y no tienen en cuenta tus mensajes.
      </p>}
      {mode==="unknown"&&<p className="mode-notice" role="alert">No se pudo verificar si Gemini está configurado. Las respuestas podrían ser pregrabadas.</p>}
      <div className="chat-log" role="log" aria-label="Historial de conversación" tabIndex={0}
        ref={log} onScroll={event=>{
          const panel=event.currentTarget;
          follow.current=panel.scrollHeight-panel.scrollTop-panel.clientHeight<16;
        }}>
        <div ref={thread} className="chat-thread">
          {messages.map((text,i)=>{
            const visitor=i%2===1;
            const entry=history[i-1];
            return <article key={i} className={visitor?"visitor-line":"character-line"}>
              <strong>{visitor?"Vos":character.name}{entry?.role==="assistant" && entry.mode==="mock"?" · Pregrabado":""}</strong>
              {visitor?<p>{text}</p>:<>
                <span className="sr-only">{text}</span>
                <p aria-hidden="true">{source==="Diálogo"&&pose==="speaking"&&i===messages.length-1?visible:text}</p>
              </>}
            </article>;
          })}
        </div>
      </div>
      {notice&&<small role="alert">{notice}</small>}
      {storageWarning&&<small role="alert">{storageWarning}</small>}
    </section>
    <form onSubmit={send}>
      <input id="message-input" aria-label="Tu mensaje" placeholder="Escribí un mensaje…" value={input}
        readOnly={pose==="thinking"} maxLength={1000} onChange={e=>setInput(e.target.value)}/>
      {busy?<button type="button" onClick={stop}>Detener</button>:
      <button disabled={busy||mode==="checking"||!input.trim()}>Enviar →</button>}
    </form>
  </main>;
}
