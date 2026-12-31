"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { listCharacters, photo, type Profile } from "./presets";
import styles from "./main-menu.module.css";

export function LoadCharacterButton() {
  const [characters, setCharacters] = useState<Profile[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    listCharacters().then(rows => {
      if (active) { setCharacters(rows); setStatus("ready"); }
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [attempt]);

  const available = status === "ready" && characters.length > 0;
  return <>
    <button className={styles.loadCharacter} type="button" disabled={!available}
      aria-haspopup="dialog" aria-describedby={available ? undefined : "saved-status"}
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>Elegir personaje</button>
    <div id="saved-status" role="status" className={styles.status}>
      {status === "loading" && "Buscando personajes…"}
      {status === "ready" && !available && "Todavía no hay personajes guardados."}
      {status === "error" && <>No se pudieron leer los personajes. <button type="button" onClick={() => {
        setStatus("loading"); setAttempt(value => value + 1);
      }}>Reintentar</button></>}
    </div>
    <dialog ref={dialog} className={styles.picker} aria-labelledby="saved-title" onClose={() => setOpen(false)}>
      <header><h2 id="saved-title">Elegir personaje</h2>
        <button type="button" aria-label="Cerrar selector" onClick={() => dialog.current?.close()}>×</button></header>
      {open && <ul>{characters.map(character => (
        <li key={character.id}><Link href={`/chat/${character.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo(character.id)} width={48} height={56} alt="" style={{objectFit:"cover"}} /><span>{character.name}</span><span aria-hidden="true">→</span>
        </Link></li>
      ))}</ul>}
    </dialog>
  </>;
}
