import {dialogue} from "./dialogue";
import { Injectable } from "@nestjs/common";
import type { CharactersService } from "../characters/characters.module";
import type { ChatRequest } from "./chat-request";

// Never present a scripted line as a response to the user's question.
const replies = [
  "Gemini no está conectado. Esta es una respuesta pregrabada de demostración.",
  "[ACTION:NOD] Seguís en modo demo. Podés probar los gestos desde Ajustes.",
  "[ACTION:RAISE_BROWS] Sin conexión a Gemini, solo puedo reproducir frases pregrabadas.",
].map(dialogue);

@Injectable()
export class MockChatProvider {
  reply(character: ReturnType<CharactersService["resolve"]>, request: ChatRequest) {
    const last = [...request.history].reverse().find(turn => turn.role === "assistant");
    const index = replies.findIndex(line => line.reply === last?.content);
    return { characterId: character.id, ...replies[(index + 1) % replies.length], mode:"mock" };
  }
}
