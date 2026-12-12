export const ranks = "23456789TJQKA";
export const deck = Array.from(
  { length: 52 },
  (_, i) => "CDHS"[Math.floor(i / 13)] + ranks[i % 13].toLowerCase(),
).map((c) => c.replace("t", "10"));
export const rank = (c) => deck.indexOf(c) % 13;
export const label = (c) =>
  c.slice(1).toUpperCase() + "♣♦♥♠"["CDHS".indexOf(c[0])];
export function deal(seed) {
  // Mulberry32 and Fisher-Yates
  const a = deck.slice();
  for (let i = 51; i; i--) {
    let t = (seed = (seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const j = Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return [0, 1].map((k) => a.filter((_, i) => i % 2 === k));
}
export class Game {
  constructor(seed, automation = false, piles = deal(seed)) {
    this.seed = seed;
    this.automation = automation;
    this.p = piles.map((a) => a.slice());
    this.pot = [];
    this.round = 0;
    this.wars = 0;
    this.big = 0;
    this.twists = 0;
    this.wins = [0, 0];
    this.phase = "flip";
    this.seen = new Map();
    this.trace = [];
    this.boundary();
  }
  boundary() {
    const key = this.p.map((a) => a.join(",")).join("|");
    if (!this.cycle) {
      if (!this.seen.has(key)) {
        this.seen.set(key, this.round);
        this.trace.push(key);
        return;
      }
      const start = this.seen.get(key);
      this.cycle = { start, length: this.round - start, count: 0 };
    }
    const c = this.cycle,
      elapsed = this.round - c.start;
    const expected = this.trace[c.start + (elapsed % c.length)];
    if (expected !== key)
      throw Error(
        JSON.stringify({
          seed: this.seed,
          round: this.round,
          expected,
          actual: key,
        }),
      );
    c.count = Math.floor(elapsed / c.length);
    if (this.automation && c.count === 3) this.finish("loop");
  }
  finish(reason) {
    this.phase = "done";
    this.outcome = reason;
  }
  endLoop() {
    if (!this.cycle || this.automation || this.phase === "done")
      throw Error("No active loop");
    this.finish("loop");
  }
  step() {
    if (this.phase === "done") throw Error("Game over");
    if (this.phase === "collect") {
      const w = this.winner;
      for (const pair of this.pot) this.p[w].push(pair[w], pair[1 - w]);
      this.pot = [];
      this.round++;
      this.wins[w]++;
      this.phase = "flip";
      if (!this.p[1 - w].length && !this.cycle)
        this.finish(w ? "computer" : "human");
      else this.boundary();
      return;
    }
    const war = this.phase === "war";
    if (war) this.wars++;
    const n = war ? Math.min(4, ...this.p.map((a) => a.length)) : 1;
    for (let i = 1; i <= n; i++)
      this.pot.push([this.p[0].shift(), this.p[1].shift(), i === n]);
    this.big = Math.max(this.big, this.pot.length * 2);
    const [a, b] = this.pot.at(-1);
    this.twist = false;
    this.short = false;
    this.winner = null;
    if (rank(a) !== rank(b)) this.winner = Number(rank(a) < rank(b));
    else if (this.p.every((a) => a.length)) {
      this.phase = "war";
      return;
    } else if (this.p.every((a) => !a.length)) {
      this.finish("exhaustion");
      return;
    } else {
      const empty = this.p[0].length ? 1 : 0;
      this.winner = war ? empty : 1 - empty;
      this.twist = war;
      this.short = !war;
      if (war) this.twists++;
    }
    this.phase = "collect";
  }
}
