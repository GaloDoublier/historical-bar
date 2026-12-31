"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { listCharacters, type Character } from "./storage";
import styles from "./main-menu.module.css";

function Thumbnail({ image }: { image: Blob }) {
  const thumbnail = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(image);
    thumbnail.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [image]);
  // Object URLs refer to photographs in the visitor's IndexedDB.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={thumbnail} width={48} height={56} alt="" loading="lazy" />;
}

export function LoadCharacterButton() {
  const [characters, setCharacters] = useState<Character[]>([]);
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
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>Cargar conversación</button>
    <div id="saved-status" role="status" className={styles.status}>
      {status === "loading" && "Buscando personajes…"}
      {status === "ready" && !available && "Todavía no hay personajes guardados."}
      {status === "error" && <>No se pudieron leer los personajes. <button type="button" onClick={() => {
        setStatus("loading"); setAttempt(value => value + 1);
      }}>Reintentar</button></>}
    </div>
    <dialog ref={dialog} className={styles.picker} aria-labelledby="saved-title" onClose={() => setOpen(false)}>
      <header><h2 id="saved-title">Cargar conversación</h2>
        <button type="button" aria-label="Cerrar selector" onClick={() => dialog.current?.close()}>×</button></header>
      {open && <ul>{characters.map(character => (
        <li key={character.id}><Link href={`/chat/${character.id}`}>
          <Thumbnail image={character.image} /><span>{character.name}</span><span aria-hidden="true">→</span>
        </Link></li>
      ))}</ul>}
    </dialog>
  </>;
}
