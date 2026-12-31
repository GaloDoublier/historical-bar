"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PuppetEditor } from "@/features/puppet/editor";
import { newRig, validRig } from "@/features/puppet/rig";
import { getCharacter, saveCharacter, type Character } from "./storage";

type Face = Pick<Character, "image" | "rig">;

export function CharacterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [face, setFace] = useState<Face | null>(null);
  const [draft, setDraft] = useState<Face | null>(null);
  const [sources, setSources] = useState<Character["sources"]>([]);
  const [existing, setExisting] = useState<Character | null>(null);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const uploadVersion = useRef(0);
  const savingLock = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const id = new URLSearchParams(window.location.search).get("edit");
      if (id) {
        const saved = await getCharacter(id);
        if (!active) return;
        if (!saved) throw new Error("No se encontró el personaje guardado.");
        setExisting(saved);
        setFace({ image: saved.image, rig: saved.rig });
        setName(saved.name);
        setSources(saved.sources);
      }
      setLoadState("ready");
    }
    void load().catch(e => {
      if (active) { setError(e.message); setLoadState("error"); }
    });
    return () => { active = false; uploadVersion.current = -1; };
  }, []);

  async function upload(file?: File) {
    if (!file) return;
    const version = ++uploadVersion.current;
    setPhotoError("");
    setReading(true);
    const url = URL.createObjectURL(file);
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
        throw new Error("Elegí un JPEG, PNG o WebP de hasta 20 MB.");
      }
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => { throw new Error("No se pudo leer la foto. Probá con otra imagen."); });
      if (img.naturalWidth * img.naturalHeight > 32_000_000 || Math.min(img.naturalWidth, img.naturalHeight) < 64) {
        throw new Error("Usá una foto de al menos 64 píxeles por lado y hasta 32 megapíxeles.");
      }
      if (version !== uploadVersion.current) return;
      const candidate = { image: file, rig: newRig(img.naturalWidth, img.naturalHeight) };
      if (!face) setFace(candidate);
      setDraft(candidate);
    } catch (e) {
      if (version === uploadVersion.current) setPhotoError(e instanceof Error ? e.message : "No se pudo leer la foto.");
    } finally {
      URL.revokeObjectURL(url);
      if (version === uploadVersion.current) setReading(false);
    }
  }

  const ready = Boolean(face && validRig(face.rig));
  const status = ready ? "✓ Rostro listo" : face ? "Falta configurar el rostro" : "Sin foto";
  const missing = !name.trim() ? "Escribí el nombre del personaje." : !face ? "Elegí una foto para continuar." : !ready ? "Confirmá el rostro en el editor para continuar." : "";
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!face || missing || reading || savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    setError("");
    try {
      const character: Character = { ...face, id: existing?.id ?? crypto.randomUUID(), name: name.trim(),
        sources, backgroundId: "rustic-bar", outfitId: "portrait-original",
        createdAt: existing?.createdAt ?? new Date().toISOString() };
      await saveCharacter(character);
      router.push(`/chat/${character.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar. Volvé a intentar.");
      savingLock.current = false;
      setSaving(false);
    }
  }

  return <div className="character-creator">
    <header className="workshop-nav"><Link href="/">← Volver al inicio</Link><span>Historical Bar</span></header>
    <main>
      <h1>{existing ? "Editar personaje" : "Crear personaje"}</h1>
      {loadState === "loading" && <p role="status">Abriendo el taller…</p>}
      {loadState === "error" && <p role="alert">{error}</p>}
      {loadState === "ready" && <form className="character-fields" onSubmit={save}>
        <div className="identity-fields">
          <label className="field" htmlFor="character-name">Nombre del personaje</label>
          <input id="character-name" required maxLength={80} value={name} disabled={saving}
            onChange={event => setName(event.target.value)} placeholder="Ej. José de San Martín" />
          <h2>Fotografía del rostro</h2>
          <p className="help" id="photo-help">Elegí una foto de frente, con la boca cerrada y el mentón completo.</p>
          <div className="photo-actions">
            <label className="file-picker">
              {face ? "Cambiar foto" : "Elegir foto"}
              <input type="file" disabled={saving} aria-label="Fotografía del rostro" aria-describedby="photo-help photo-format"
                accept="image/png,image/jpeg,image/webp" onChange={event => {
                  void upload(event.target.files?.[0]); event.target.value = "";
                }} />
            </label>
            {face && <button type="button" className="quiet-button" disabled={reading || saving}
              onClick={() => setDraft(face)}>{ready ? "Editar rostro" : "Configurar rostro"}</button>}
            <span className={ready ? "ready-state" : "photo-state"} role="status">{reading ? "Leyendo foto…" : status}</span>
          </div>
          <p className="format-note" id="photo-format">JPEG, PNG o WebP · Hasta 20 MB</p>
          {photoError && <p role="alert" className="error-message">{photoError}</p>}
        </div>
        <div className="completion-fields">
          <details className="sources-section">
            <summary>Fuentes <small>{sources.length ? `(${sources.length})` : "(opcional)"}</small></summary>
            <p className="help">Sólo se guardan los datos de los archivos en este navegador. Los documentos no se suben ni se procesan.</p>
            <label className="file-picker">Adjuntar documentos<input type="file" multiple disabled={saving} aria-label="Adjuntar bibliografía"
              onChange={event => {
                const files = Array.from(event.target.files ?? []).map(file => ({
                  name: file.name, size: file.size, type: file.type, status: "not-processed" as const,
                }));
                setSources(previous => [...previous, ...files]); event.target.value = "";
              }} /></label>
            <ul className="source-list">{sources.map((source, index) => <li key={index}>
              <span>{source.name} · {Math.ceil(source.size / 1024)} KB</span>
              <button type="button" disabled={saving} aria-label={`Quitar ${source.name}`}
                onClick={() => setSources(previous => previous.filter((_, i) => i !== index))}>Quitar</button>
            </li>)}</ul>
          </details>
          {error && <p role="alert" className="error-message">{error}</p>}
          <button className="action-link" disabled={saving || reading || !!missing} aria-describedby="save-help">
            {saving ? "Guardando…" : "Guardar y abrir conversación"} <span aria-hidden="true">→</span>
          </button>
          <p className="help" id="save-help" role="status">{missing || "Se guarda en este navegador."}</p>
        </div>
      </form>}
    </main>
    {draft && <PuppetEditor image={draft.image} initial={draft.rig}
      onCancel={() => setDraft(null)}
      onConfirm={rig => { setFace({ image: draft.image, rig }); setDraft(null); }} />}
  </div>;
}
