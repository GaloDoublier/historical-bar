import { Body, Controller, HttpCode, Module, Post } from "@nestjs/common";
import { CharactersModule, CharactersService } from "../characters/characters.module";
import { parseChat } from "./chat-request";
import { MockChatProvider } from "./mock-chat.provider";

@Controller("chat")
class ChatController {
  constructor(private readonly characters: CharactersService, private readonly provider: MockChatProvider) {}

  @Post()
  @HttpCode(200)
  chat(@Body() body: unknown) {
    const request = parseChat(body);
    return this.provider.reply(this.characters.resolve(request.characterId), request);
  }
}

@Module({ imports: [CharactersModule], controllers: [ChatController], providers: [MockChatProvider] })
export class ChatModule {}
