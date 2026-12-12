import { Game, deck, label } from "./web/engine.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const fixture = (a, b) => new Game(0, false, [a.split(" "), b.split(" ")]);
for (let n = 1; n <= 4; n++)
  for (let side = 0; side < 2; side++) {
    const p = [
      ["H8", ...["H2", "H3", "H4"].slice(0, n - 1), "Hk"],
      ["S8", ...["S2", "S3", "S4"].slice(0, n - 1), "Sk", "Sa"],
    ];
    const g = new Game(0, false, side ? p.slice().reverse() : p);
    g.step();
    g.step();
    assert.equal(g.winner, side);
    assert(g.twist);
    g.step();
    assert.deepEqual(
      g.p[side],
      p[0].flatMap((v, i) => [v, p[1][i]]),
    );
  }
let g = fixture("H8", "S8 S2");
g.step();
assert.equal(g.winner, 1);
g.step();
assert.throws(() => g.step());
g = fixture("H8 H2", "S8 S2");
g.step();
g.step();
assert.equal(g.outcome, "exhaustion");
g = fixture("H8 H2 H3 H4 Hk Ha", "S8 S2 S3 S4 Sk S5");
g.step();
g.step();
assert.equal(g.phase, "war");
g.step();
assert.equal(g.winner, 0);
assert(!g.twist);
g = fixture("H8 H2 H3 H4 Hk", "S8 S2 S3 S4 Sk");
g.step();
g.step();
assert.equal(g.outcome, "exhaustion");
g = fixture("H8 H2 Hq", "S8 S2 Sk S3");
g.step();
g.step();
assert.equal(g.winner, 1);
g = fixture("H8 H2 H3 H4 Hk H5 H6 H7 Ha", "S8 S2 S3 S4 Sk S5 S6 S7 S9");
g.step();
g.step();
g.step();
assert.equal(g.big, 18);
for (const auto of [false, true]) {
  const f = new Game(0, auto, [
    ["H2", "H5"],
    ["H6", "H3", "H4"],
  ]);
  while (f.round < 20) f.step();
  assert.deepEqual(f.cycle, { start: 2, length: 6, count: 3 });
  if (auto) assert.equal(f.outcome, "loop");
  else {
    f.step();
    f.step();
    f.endLoop();
    assert.equal(f.outcome, "loop");
  }
}
const broken = new Game(0, true, [
  ["H2", "H5"],
  ["H6", "H3", "H4"],
]);
while (!broken.cycle) broken.step();
broken.p[0].reverse();
broken.step();
assert.throws(() => broken.step(), /expected/);
const results = [],
  counts = {};
for (let seed = 1; seed <= 1000; seed++) {
  const g = new Game(seed, true);
  while (!g.outcome) {
    g.step();
    const cards = [...g.p[0], ...g.p[1], ...g.pot.flatMap(([a, b]) => [a, b])];
    assert.equal(cards.length, 52);
    assert.equal(new Set(cards).size, 52);
    if (g.phase === "collect" && !g.twist && !g.short) {
      const [a, b] = g.pot.at(-1);
      const value = (c) =>
        Number(c.slice(1)) || { j: 11, q: 12, k: 13, a: 14 }[c[1]];
      assert.equal(g.winner, Number(value(a) < value(b)));
    }
  }
  counts[g.outcome] = (counts[g.outcome] || 0) + 1;
  results.push({
    seed,
    outcome: g.outcome,
    rounds: g.round,
    wars: g.wars,
    twists: g.twists,
    biggest: g.big,
    cycle: g.cycle,
  });
}
fs.writeFileSync("results.json", JSON.stringify({ counts, results }, null, 2));
console.log(
  counts,
  results.find((r) => r.twists),
  results.find((r) => r.cycle),
);
