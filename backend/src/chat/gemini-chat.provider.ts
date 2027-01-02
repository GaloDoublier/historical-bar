import { actingPrompt } from "../characters/prompts/global.prompt";
import { dialogue } from "./dialogue";
import { GoogleGenAI } from "@google/genai";
import {
  BadGatewayException, GatewayTimeoutException, HttpException, Injectable, Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ChatBudget } from "./chat-budget";
import type { ChatRequest } from "./chat-request";

const model = "gemini-3.5-flash-lite";

@Injectable()
export class GeminiChatProvider {
  private readonly logger = new Logger(GeminiChatProvider.name);
  private readonly sdk: GoogleGenAI | undefined;

  constructor(private readonly budget: ChatBudget) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) this.sdk = new GoogleGenAI({ apiKey, vertexai: false, apiVersion: "v1" });
  }

  get enabled() { return !!this.sdk; }

  async reply(systemPrompt: string, request: ChatRequest, client: string) {
    if (!this.sdk) throw new ServiceUnavailableException();
    const { characterId, history, message } = request;
    const input = [...history, { role: "user", content: message }].map(turn => ({
      type: turn.role === "user" ? "user_input" as const : "model_output" as const,
      content: [{ type: "text" as const, text: turn.content }],
    }));
    // Conservative UTF-8 estimate including framing, reconciled after generation.
    systemPrompt+=actingPrompt(request.emotion);
    const estimate = Buffer.byteLength(systemPrompt + JSON.stringify(input)) + 256;
    const reservation = this.budget.reserve(client, estimate);
    const start = Date.now();
    let status = "error";
    let tokensIn, tokensOut, thoughts, total;
    try {
      const result = await this.sdk.interactions.create({
        model, input, system_instruction: systemPrompt, store: false,
        automatic_continuation: false, generation_config: { max_output_tokens: 256 },
      }, { maxRetries: 0, timeout: 30_000 });
      tokensIn = result.usage?.total_input_tokens;
      tokensOut = result.usage?.total_output_tokens;
      thoughts = result.usage?.total_thought_tokens;
      total = result.usage?.total_tokens;
      status = result.status ?? "unknown";
      const parsed = dialogue(result.output_text??"");
      if (status !== "completed" || !parsed.reply) {
        throw new BadGatewayException("Gemini no devolvió una respuesta completa");
      }
      return { characterId, ...parsed, mode: "gemini" };
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      const code = error instanceof Error && "status" in error ? error.status : undefined;
      status = typeof code === "number" ? "http_" + code : "transport_error";
      if (code === 429) throw new HttpException("Cuota de Gemini agotada", 429);
      if (code === 401 || code === 403 || code === 400) {
        throw new ServiceUnavailableException("Revisá la configuración de Gemini");
      }
      if (error instanceof Error && /timeout/i.test(error.constructor.name)) {
        status = "timeout";
        throw new GatewayTimeoutException("Gemini tardó demasiado");
      }
      throw new BadGatewayException("No se pudo consultar Gemini");
    } finally {
      reservation.finish(tokensIn);
      this.logger.log({
        model, characterId, status, dailyAttempt: reservation.dailyAttempt,
        latencyMs: Date.now() - start, tokensIn, tokensOut, thoughts, total,
        estimatedUsd: tokensIn !== undefined && total !== undefined
          ? (tokensIn * 0.30 + Math.max(0, total - tokensIn) * 2.50) / 1e6 : undefined,
      });
    }
  }
}
