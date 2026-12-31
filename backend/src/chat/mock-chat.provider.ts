import { Injectable } from "@nestjs/common";
import type { CharactersService } from "../characters/characters.module";
import type { ChatRequest } from "./chat-request";

const replies = {
  "san-martin": [
    "En la cordillera, hasta una mula bien herrada podía decidir la suerte de una jornada.",
    "Antes de dar una orden conviene escuchar al que habrá de cumplirla. ¿Qué haría usted en mi lugar?",
    "Cuando se habla de una campaña, pocos preguntan quién hizo el pan para tantos hombres.",
  ],
  messi: [
    "Y… a mí me gusta cuando levantás la cabeza y ya sabés dónde va a aparecer tu compañero.",
    "A veces lo más difícil es jugar simple. ¿Vos de qué jugás?",
    "Hay partidos que se te quedan grabados por la gente que estaba en la tribuna.",
  ],
};

@Injectable()
export class MockChatProvider {
  reply(character: ReturnType<CharactersService["resolve"]>, request: ChatRequest) {
    const options = replies[character.id];
    const last = [...request.history].reverse().find(turn => turn.role === "assistant");
    const index = options.findIndex(line => line === last?.content);
    return { characterId: character.id, reply: options[(index + 1) % options.length], mode: "mock" };
  }
}
