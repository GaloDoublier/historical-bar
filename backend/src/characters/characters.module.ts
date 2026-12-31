import { Controller, Get, Injectable, Module, NotFoundException, Param } from "@nestjs/common";
import globalPrompt from "./prompts/global.prompt";
import general from "./prompts/san-martin.prompt";
import messi from "./prompts/messi.prompt";

const catalog = [
  { id: "san-martin", name: "José de San Martín", greeting: "Buenas noches. Tome asiento. ¿Qué lo trae por aquí?", prompt: general },
  { id: "messi", name: "Lionel Messi", greeting: "¿Cómo andás? Sentate, ¿de qué querés charlar?", prompt: messi },
] as const;

function profile({ id, name, greeting }: Pick<typeof catalog[number], "id" | "name" | "greeting">) {
  return { id, name, greeting };
}

@Injectable()
export class CharactersService {
  list() { return catalog.map(profile); }

  resolve(id: string) {
    const entry = catalog.find(item => item.id === id);
    if (!entry) throw new NotFoundException("Personaje desconocido");
    return { ...profile(entry), systemPrompt: [globalPrompt, entry.prompt].join("\n") };
  }
}

@Controller("characters")
class CharactersController {
  constructor(private readonly characters: CharactersService) {}

  @Get()
  list() { return this.characters.list(); }

  @Get(":id")
  detail(@Param("id") id: string) { return profile(this.characters.resolve(id)); }
}

@Module({ controllers: [CharactersController], providers: [CharactersService], exports: [CharactersService] })
export class CharactersModule {}
