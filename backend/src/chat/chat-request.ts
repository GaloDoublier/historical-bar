import {emotions,member,type Emotion} from "./catalog";
import { BadRequestException } from "@nestjs/common";

type Turn = { role: "user" | "assistant"; content: string };
export type ChatRequest = { characterId: string; message: string; emotion:Emotion; history: Turn[] };

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every(key => keys.includes(key));
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.length <= 1000 && !!value.trim();
}

export function parseChat(body: unknown): ChatRequest {
  if (!record(body, ["characterId", "message", "history", "emotion"]) ||
      !text(body.characterId) || body.characterId.length > 64 || !text(body.message)) {
    throw new BadRequestException("Solicitud inválida");
  }
  const { history = [], emotion="NEUTRAL" } = body;
  if(!member(emotions,emotion))throw new BadRequestException("Emoción inválida");
  if (!Array.isArray(history) || history.length > 10 || !history.every((item: unknown) =>
    record(item, ["role", "content"]) && text(item.content) &&
    (item.role === "user" || item.role === "assistant"))) {
    throw new BadRequestException("Historial inválido");
  }
  return { emotion, characterId: body.characterId, message: body.message.trim(), history };
}
