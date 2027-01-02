import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const port = Number(config.get("PORT", "3001"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }
  app.enableCors({
    origin: config.get("FRONTEND_ORIGIN", "http://localhost:3000"),
  });
  if (process.env.GEMINI_API_KEY?.trim()) {
    await app.listen(port, "127.0.0.1");
  } else {
    await app.listen(port);
  }
}

void bootstrap();
