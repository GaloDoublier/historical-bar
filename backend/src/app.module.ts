import { CharactersModule } from "./characters/characters.module";
import { ChatModule } from "./chat/chat.module";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { HealthModule } from "./health/health.module";

@Module({
  imports: [ConfigModule.forRoot(), HealthModule, CharactersModule, ChatModule],
})
export class AppModule {}
