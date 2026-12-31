import { HttpException, Injectable } from "@nestjs/common";

const pacific = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles" });

@Injectable()
export class ChatBudget {
  private day = "";
  private count = 0;
  private readonly busy = new Set<string>();
  private recent: { at: number; tokens: number }[] = [];

  reserve(client: string, tokens: number, now = Date.now()) {
    const day = pacific.format(now);
    if (this.day !== day) {
      this.day = day;
      this.count = 0;
    }
    this.recent = this.recent.filter(entry => now - entry.at < 60_000);
    const used = this.recent.reduce((sum, entry) => sum + entry.tokens, 0);
    if (this.busy.has(client) || this.count >= 400 || this.recent.length >= 12 ||
        used + tokens > 200_000) {
      throw new HttpException("Límite local de chat alcanzado", 429);
    }
    const entry = { at: now, tokens };
    this.recent.push(entry);
    this.busy.add(client);
    return {
      dailyAttempt: ++this.count,
      finish: (actual?: number) => {
        this.busy.delete(client);
        if (actual !== undefined) entry.tokens = actual;
      },
    };
  }
}
