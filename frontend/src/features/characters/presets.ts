import { validRig, type PuppetRigV1 } from "@/features/puppet/rig";
import messi from "./presets/messi.rig.json";
import general from "./presets/san-martin.rig.json";

const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/$/, "");
const presets = {
  messi: { file: "messi.jpg", rig: messi },
  "san-martin": { file: "san-martin.jfif", rig: general },
};

type Id = keyof typeof presets;
export type Profile = { id: Id; name: string; greeting: string };
export type Guest = Profile & { image: Blob; rig: PuppetRigV1 };
export const photo = (id: Id) => "/assets/images/default-characters/" + presets[id].file;
export const rigKey = (id: Id) => "historical-bar:rig:v1:" + id;

function loadRig(id: Id): PuppetRigV1 {
  const initial: PuppetRigV1 = { ...presets[id].rig, version: 1 };
  try {
    const saved = localStorage.getItem(rigKey(id));
    if (saved) {
      const rig = JSON.parse(saved);
      if (rig.version === 1 && rig.portrait.width === initial.portrait.width &&
          rig.portrait.height === initial.portrait.height && validRig(rig)) return rig;
    }
  } catch { /* Unavailable storage or damaged override. */ }
  return initial;
}

async function request(path: string, options?: RequestInit) {
  const response = await fetch(api + path, { signal: AbortSignal.timeout(12000), ...options });
  if (!response.ok) throw new Error("No se pudo completar la solicitud.");
  return response.json();
}

export async function listCharacters(): Promise<Profile[]> {
  return request("/characters");
}

export async function getCharacter(id: string): Promise<Guest> {
  if (!Object.hasOwn(presets, id)) throw new Error("Personaje desconocido.");
  const profile: Profile = await request("/characters/" + id);
  if (profile.id !== id) throw new Error("Personaje incorrecto.");
  const response = await fetch(photo(profile.id));
  if (!response.ok) throw new Error("No se pudo cargar el retrato.");
  return { ...profile, image: await response.blob(), rig: loadRig(profile.id) };
}

export async function chat(characterId: Id, messages: string[], signal: AbortSignal): Promise<string> {
  const history = messages.slice(0, -1).map((content, i) => ({
    role: i % 2 ? "user" : "assistant", content,
  })).slice(-10);
  const data = await request("/chat", {
    method: "POST",
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ characterId, history, message: messages.at(-1) }),
  });
  if (data.mode !== "mock" || data.characterId !== characterId || typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("Respuesta inválida.");
  }
  return data.reply;
}
