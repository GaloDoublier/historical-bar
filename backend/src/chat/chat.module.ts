import { Body, Controller, Get, Header, HttpCode, Injectable, Ip, Module, Post } from "@nestjs/common";
import { GeminiChatProvider } from "./gemini-chat.provider";
import { ChatBudget } from "./chat-budget";
import { CharactersModule, CharactersService } from "../characters/characters.module";
import { parseChat } from "./chat-request";
import { MockChatProvider } from "./mock-chat.provider";

@Injectable()
class ChatService {
  constructor(
    private readonly characters: CharactersService,
    private readonly mock: MockChatProvider,
    private readonly gemini: GeminiChatProvider,
  ) {}

  mode() {
    return { mode: this.gemini.enabled ? "gemini" : "mock" };
  }

  async reply(body: unknown, client: string) {
    const request = parseChat(body);
    const character = this.characters.resolve(request.characterId);
    return this.gemini.enabled
      ? this.gemini.reply(character.systemPrompt, request, client)
      : this.mock.reply(character, request);
  }
}

@Controller("chat")
class ChatController {
  constructor(private readonly service: ChatService) {}

  @Get("mode")
  @Header("Cache-Control", "no-store")
  mode() {
    return this.service.mode();
  }

  @Post()
  @HttpCode(200)
  chat(@Body() body: unknown, @Ip() client: string) {
    return this.service.reply(body, client);
  }
}

@Module({
  imports: [CharactersModule], controllers: [ChatController],
  providers: [ChatService, MockChatProvider, GeminiChatProvider, ChatBudget],
})
export class ChatModule {}
