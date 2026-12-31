"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PuppetEditor } from "@/features/puppet/editor";
import { validRig } from "@/features/puppet/rig";
import { getCharacter, rigKey, type Guest } from "./presets";

export function PresetForm() {
  const router = useRouter();
  const [guest, setGuest] = useState<Guest>();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(location.search).get("edit");
    if (!id) { router.replace("/"); return; }
    getCharacter(id).then(result => { if (active) setGuest(result); })
      .catch(() => { if (active) setError("No se pudo abrir el personaje."); });
    return () => { active = false; };
  }, [router]);

  function persist(person: Guest, reset = false) {
    if (reset && !confirm("¿Descartar tus ajustes y volver al rostro original?")) return;
    try {
      if (reset) localStorage.removeItem(rigKey(person.id));
      else localStorage.setItem(rigKey(person.id), JSON.stringify(person.rig));
      router.push("/chat/" + person.id);
    } catch {
      setError("No se pudo guardar en este navegador.");
    }
  }

  const back = guest ? "/chat/" + guest.id : "/";
  return <div className="character-creator">
    <header className="workshop-nav"><Link href={back}>← Volver</Link><span>Historical Bar</span></header>
    <main>
      <h1>{guest?.name ?? "Taller de personajes"}</h1>
      {error && <p role="alert" className="error-message">{error}</p>}
      {guest && <form className="character-fields" onSubmit={event => {
        event.preventDefault();
        if (validRig(guest.rig)) persist(guest);
      }}>
        <div className="identity-fields">
          <h2>Fotografía del rostro</h2>
          <div className="photo-actions">
            <button type="button" className="quiet-button" onClick={() => setEditing(true)}>
              {validRig(guest.rig) ? "Editar rostro" : "Configurar rostro"}
            </button>
            <button type="button" className="quiet-button" onClick={() => persist(guest, true)}>Restablecer original</button>
          </div>
        </div>
        <div className="completion-fields">
          {process.env.NODE_ENV === "development" && validRig(guest.rig) &&
            <a className="quiet-button" download={guest.id + ".rig.json"}
              href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(guest.rig, null, 2))}>
              Exportar configuración JSON
            </a>}
          <button className="action-link" disabled={!validRig(guest.rig)}>Guardar y abrir conversación →</button>
          <p className="help">Los ajustes se guardan solo en este navegador.</p>
        </div>
      </form>}
    </main>
    {guest && editing && <PuppetEditor image={guest.image} initial={guest.rig}
      onCancel={() => setEditing(false)}
      onConfirm={rig => { setGuest({ ...guest, rig }); setEditing(false); }} />}
  </div>;
}
