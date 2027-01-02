"use client";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { chat, getCharacter, type Guest as Character } from "@/features/characters/presets";
import { Scene, type Pose } from "./scene";
import "./room.css";
import { createSpeechMotion } from "./speech-motion";
import { spanishVoices } from "./voices";
import { loadHistory, saveHistory } from "./history";

export function ConversationRoom({characterId}:{characterId:string}) {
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
function TypedLine({text, complete, rate}:{text:string; complete:boolean; rate:number}) {
  const [count,setCount]=useState(0);
  const [delay]=useState(()=>42/rate);
  useEffect(()=>{
    if(complete)return;
    const letters=Array.from(new Intl.Segmenter("es").segment(text));
    let index=0;
    const advance=()=>{
      const {index:start,segment}=letters[index++];
      setCount(start+segment.length);
      if(index<letters.length){
        timer=window.setTimeout(advance,delay*(/[.,!?…]/.test(segment)?4:1));
      }
    };
    let timer=window.setTimeout(advance,delay);
    return ()=>clearTimeout(timer);
  },[text,complete,delay]);


  const end=complete?text.length:count;
  return <p aria-hidden="true">{text.slice(0,end)}<span className="motion-safe:hidden">{text.slice(end)}</span></p>;
}

function Table({character}:{character:Character}) {
  const [history,setHistory]=useState(()=>loadHistory(character.id));
  const [messages,setMessages]=useState(()=>[character.greeting,...history.map(entry=>entry.content)]);
  const last=history.at(-1);
  const mode=last?.role==="assistant"?last.mode:undefined;
  const [storageWarning,setStorageWarning]=useState("");
  const [input,setInput]=useState("");
  const [pose,setPose]=useState<Pose>("idle");
  const [motion,setMotion]=useState<ReturnType<typeof createSpeechMotion>>();
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [voice,setVoice]=useState("");
  const selectedVoice=voices.find(v=>v.voiceURI===voice)??voices[0];
  const [notice,setNotice]=useState("");
  const [settings,configure]=useState({pitch:0.7,rate:0.9,volume:1,drink:10,blink:3,x:0,y:0,zoom:1});
  const timer=useRef<number>(0);
  const speech=useRef<SpeechSynthesisUtterance|null>(null);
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
  const busy=pose==="thinking"||pose==="speaking";
  const started=messages.length>1;

  useEffect(()=>{
    const synth=window.speechSynthesis;
    const refresh=()=>setVoices(spanishVoices(synth.getVoices()));
    if(synth){refresh();synth.addEventListener("voiceschanged",refresh);}
    return ()=>{
      clearTimeout(timer.current);
      synth?.removeEventListener("voiceschanged",refresh);
      if(speech.current){speech.current=null;synth?.cancel();}
    };
  },[]);

  useEffect(()=>{
    if(!started||busy||!settings.drink)return;
    const drinking=pose==="drinking";
    const id=window.setTimeout(()=>setPose(drinking?"idle":"drinking"),drinking?2100:settings.drink*1000);
    return ()=>clearTimeout(id);
  },[started,busy,pose,settings.drink]);

  function finish(failed=false){
    clearTimeout(timer.current);
    if(speech.current){speech.current=null;window.speechSynthesis.cancel();}
    setMotion(undefined);
    if(failed){
      setNotice("No se pudo reproducir la voz. Probá con otra voz del navegador.");
      timer.current=window.setTimeout(()=>setPose("idle"),2200);
    }else setPose("idle");
  }

  const respond=useEffectEvent((text:string)=>{
    setMessages(old=>[...old,text]);
    setPose("speaking");
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return finish(true);
    const line=new SpeechSynthesisUtterance(text);
    speech.current=line;
    line.voice=selectedVoice??null;
    line.lang=line.voice?.lang??"es-ES";
    line.pitch=settings.pitch;
    line.rate=settings.rate;
    line.volume=settings.volume;
    const rhythm=createSpeechMotion(text,line.rate);
    line.onboundary=event=>{
      if(speech.current===line)rhythm.boundary(event.charIndex,performance.now(),event.name);
    };
    line.onpause=()=>{if(speech.current===line)rhythm.pause(performance.now());};
    line.onresume=()=>{if(speech.current===line)rhythm.resume(performance.now());};
    line.onstart=()=>{
      if(speech.current!==line)return;
      rhythm.start(performance.now());
      setMotion(rhythm);
      clearTimeout(timer.current);
      timer.current=window.setTimeout(()=>finish(true),60000);
    };
    line.onend=()=>{if(speech.current===line)finish();};
    line.onerror=()=>{if(speech.current===line)finish(true);};
    timer.current=window.setTimeout(()=>finish(true),8000);
    try{window.speechSynthesis.speak(line);}catch{finish(true);}
  });

  useEffect(()=>{
    if(pose!=="thinking")return;
    const controller=new AbortController();
    chat(character.id,messages,controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      const updated: typeof history = [...history,
        {role:"user",content:messages.at(-1)!},
        {role:"assistant",content:result.reply,mode:result.mode},
      ];
      setHistory(updated);
      setStorageWarning(saveHistory(character.id,updated)?"":"No se pudo guardar el historial en este navegador.");
      respond(result.reply);
    }).catch(error=>{
      if(controller.signal.aborted)return;
      setInput(messages.at(-1)??"");
      setMessages(old=>old.slice(0,-1));
      setNotice(error instanceof Error && error.name==="Error" ? error.message : "No se pudo enviar el mensaje. Volvé a intentarlo.");
      setPose("idle");
    });
    return ()=>controller.abort();
  },[pose,messages,character.id,history]);

  function resetChat(){
    if(busy||!window.confirm("¿Borrar la conversación con "+character.name+" en este navegador?"))return;
    if(!saveHistory(character.id,[])){
      setStorageWarning("No se pudo borrar el historial del navegador.");
      return;
    }
    setHistory([]);
    setMessages([character.greeting]);
    setPose("idle");
    setNotice("");
    setStorageWarning("");
    follow.current=true;
  }

  function send(e:React.FormEvent){
    e.preventDefault();
    if(!input.trim()||busy)return;

    follow.current=true;
    setMessages(old=>[...old,input.trim()]);
    setInput("");
    setNotice("");
    setPose("thinking");

  }

  function range(key:keyof typeof settings,title:string,min:number,max:number,step:number,unit=""){
    return <label>{title} <output>{settings[key]}{unit}</output>
      <input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>{
        const value=e.target.valueAsNumber;
        configure(old=>({...old,[key]:value}));
        if(key==="drink"&&!value&&pose==="drinking")setPose("idle");
      }}/>
    </label>;
  }

  return <main className="tavern">
    <Scene character={character} pose={pose} fit={settings} blink={settings.blink} speechOpening={motion?.opening}/>
    <nav>
      <Link href="/">← Menú</Link>

      <details>
        <summary>Ajustes</summary>
        <aside>
          <button type="button" disabled={busy||!started} onClick={resetChat}>Reiniciar conversación</button>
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
    <section className="dialogue" aria-labelledby="speaker">
      <header>
        <h1 id="speaker" title={character.name}>{character.name}</h1>
        <span role="status" data-testid="character-state">{labels[pose]} · {mode==="gemini"?"Simulación con Gemini":mode==="mock"?"Simulación sin IA":"Simulación"}</span>
      </header>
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
              <strong>{visitor?"Vos":character.name}{entry?.role==="assistant" && entry.mode==="mock"?" · Sin IA":""}</strong>
              {visitor?<p>{text}</p>:<>
                <span className="sr-only">{text}</span>
                <TypedLine text={text} rate={settings.rate}
                  complete={i<messages.length-1||(started&&pose!=="speaking")}/>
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
      {pose==="speaking"?<button type="button" onClick={()=>finish()}>Detener</button>:
      <button disabled={busy||!input.trim()}>Enviar →</button>}
    </form>
  </main>;
}
