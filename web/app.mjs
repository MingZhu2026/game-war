import { Game, label } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, i) => i);
function sky() {
  const c = document.querySelector("canvas"),
    g = c.getContext("2d"),
    w = (c.width = innerWidth),
    h = (c.height = innerHeight);
  let seed = 42,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let [x, y, radius, color] of [
    [0.5, 0.48, 0.55, "#282057"],
    [0.96, 0.7, 0.36, "#431586"],
    [0.02, 0.28, 0.28, "#2c1471"],
  ]) {
    let bg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * w);
    bg.addColorStop(0, color);
    bg.addColorStop(1, "transparent");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 18000; i++) {
    let x = r() * w,
      y = r() * h;
    if (i > 1000) {
      let t = x / w;
      y =
        h *
        (0.88 -
          0.68 * t +
          0.15 * Math.sin(6 * t) +
          (r() + r() + r() - 1.5) * 0.19);
      g.fillStyle = "rgba(167,112,255," + 0.13 * r() + ")";
      g.fillRect(x, y, 2, 2);
    } else {
      g.fillStyle = "rgba(229,225,255," + r() * 0.85 + ")";
      g.fillRect(x, y, 1, 1);
      if (i % 45 === 0) {
        g.fillRect(x - 3, y, 7, 1);
        g.fillRect(x, y - 3, 1, 7);
      }
    }
  }
}
sky();
onresize = sky;
const back =
  '<svg viewBox="0 0 100 140" aria-hidden="true" fill="none" stroke="#ede5ff" stroke-width=".65"><rect x="1" y="1" width="98" height="138" rx="6" fill="#101333" stroke-width="2"/><rect x="5" y="5" width="90" height="130" rx="3"/><path d="M5 30L30 5H70L95 30V110L70 135H30L5 110Z M50 5L95 70 50 135 5 70Z"/>' +
  range(48)
    .map(
      (i) =>
        '<path transform="translate(50 70) scale(1 1.4) rotate(' +
        i * 7.5 +
        ')" d="M0 19V' +
        (i % 2 ? 30 : 39) +
        '"/>',
    )
    .join("") +
  '<circle cx="50" cy="70" r="24" fill="#111332"/><circle cx="50" cy="70" r="21"/><path fill="#f5eeff" d="M54 54A16 16 0 1 0 64 79Q42 82 54 54Z M61 59l1 6 5 1-5 1-1 6-1-6-5-1 5-1Z"/><path d="M50 8V33M50 107V132M8 70H24M76 70H92"/></svg>';
function piles(a, b) {
  $("left").innerHTML = (a ? back : "") + "You · " + a;
  $("right").innerHTML = (b ? back : "") + "CPU · " + b;
}
const table = $("cards"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
function moveCard(card, side, out = false) {
  if (reduced.matches) return;
  const src = $(side ? "right" : "left").getBoundingClientRect(),
    dst = card.getBoundingClientRect();
  const dx = src.x + src.width / 2 - dst.x - dst.width / 2,
    dy = src.y + src.height / 2 - dst.y - dst.height / 2;
  const path = [
    {
      transform:
        "translate(" +
        dx +
        "px," +
        dy +
        "px) rotate(" +
        (side ? 18 : -18) +
        "deg) scale(.7)",
      opacity: 0,
    },
    { transform: "none", opacity: 1 },
  ];
  card.animate(out ? path.reverse() : path, {
    duration: (out ? 450 : 300) / rate,
    easing: "ease-out",
    fill: "forwards",
  });
}
function addCard(side, col, code) {
  table.insertAdjacentHTML(
    "beforeend",
    code
      ? face(code)
      : '<div class="card covered" role="img" aria-label="Face down">' +
          back +
          "</div>",
  );
  const card = table.lastElementChild;
  card.style.gridArea = side + 1 + " / " + col;
  moveCard(card, side);
}
let game,
  rate = 1,
  playing = false,
  timer,
  task,
  history = [],
  demo = false;
function face(c) {
  return (
    '<div class="card" role="img" aria-label="' +
    label(c) +
    '"><img alt="" src="cards/' +
    c +
    '.svg"></div>'
  );
}
function schedule() {
  clearTimeout(timer);
  if (playing && !task && !game.outcome)
    timer = setTimeout(advance, 1500 / rate);
}
function play(on) {
  if (task && (playing || on)) task.paused = !on;
  playing = on;
  $("auto").textContent = on ? "Ⅱ Pause" : task?.paused ? "▶︎ Resume" : "▶︎ Auto play";
  schedule();
}
async function wait(ms, token) {
  if (!reduced.matches)
    await new Promise((done) => setTimeout(done, ms / rate));
  while (token === task && token.paused)
    await new Promise((done) => setTimeout(done, 50));
  return token === task;
}
function controls() {
  const done = !!game.outcome;
  $("flip").disabled = !!task || done;
  $("auto").disabled = done;
  $("flip").textContent = done
    ? "Game over"
    : task
      ? "Dealing…"
      : { flip: "Flip cards", war: "Reveal War", collect: "Collect" }[
          game.phase
        ];
  $("end").hidden = !game.cycle || done || !!task;
  $("round").textContent =
    "✦  ROUND " + (game.round + (game.pot.length ? 1 : 0)) + "  ✦";
}
function show() {
  const g = game,
    w = g.winner;
  piles(...g.p.map((a) => a.length));
  let title, detail;
  if (g.outcome) {
    play(false);
    title = {
      human: "You won the game!",
      computer: "Computer wins the game",
      loop: "Draw",
      exhaustion: "Draw",
    }[g.outcome];
    detail =
      g.outcome === "loop"
        ? "You ended the repeating game."
        : g.outcome === "exhaustion"
          ? "Both piles ran out on a tie."
          : "All 52 cards collected in " + g.round + " rounds.";
  } else if (g.phase === "flip") {
    title = w ? "Computer collects" : "You collect";
    detail = "Ready for the next round.";
  } else {
    const pair = g.pot.at(-1),
      total = g.pot.length * 2;
    if (g.phase === "war") {
      const down = Math.min(3, ...g.p.map((p) => p.length - 1));
      title = g.pot.length > 1 ? "War again!" : "War!";
      detail = "Tie · " + down + " face down each, then one face up.";
    } else {
      title = g.twist ? "Twist of Fate" : w ? "Computer wins" : "You win";
      detail =
        (g.twist
          ? "Last card tied. " + (w ? "Computer wins!" : "You win!")
          : g.short
            ? "No cards left for War."
            : label(pair[w]) + " beats " + label(pair[1 - w])) +
        " · " +
        total +
        " cards in the pot";
      const card =
        table.querySelectorAll(".card")[
          table.querySelectorAll(".card").length - 2 + w
        ];
      card.classList.add("hero");
      card.setAttribute(
        "aria-label",
        card.getAttribute("aria-label") + ", winner",
      );
      card.insertAdjacentHTML("beforeend", "<span>WINNER</span>");
    }
  }
  if (g.cycle && !g.outcome)
    detail =
      "Loop detected · " +
      g.cycle.length +
      " rounds · " +
      g.cycle.count +
      " complete";
  $("result").textContent = title;
  $("detail").textContent = detail;
  controls();
}
async function advance() {
  if (game.outcome || task) return;
  const g = game,
    token = (task = { paused: false }),
    phase = g.phase,
    start = g.pot.length;
  clearTimeout(timer);
  controls();
  if (phase === "collect") {
    const side = g.winner;
    for (const card of table.querySelectorAll(".card")) {
      card.getAnimations().forEach((a) => a.cancel());
      moveCard(card, side, true);
    }
    if (!(await wait(460, token))) return;
    g.step();
    table.removeAttribute("style");
    table.className = "";
    table.innerHTML = '<div class="slot">✦</div><div class="slot">✦</div>';
  } else {
    g.step();
    const pair = g.pot.at(-1);
    if (phase === "flip") {
      table.removeAttribute("style");
      table.className = "";
      table.innerHTML = face(pair[0]) + face(pair[1]);
      piles(...g.p.map((p) => p.length));
      $("result").textContent = "Revealing…";
      $("detail").textContent = "";
      if (!(await wait(370, token))) return;
    } else {
      const cols = g.pot.length;
      table.className = "field";
      if (cols > 5) {
        table.style.setProperty(
          "--w",
          "min(" +
            (matchMedia("(max-width:720px)").matches ? 78 : 55) / cols +
            "vw,17vh,135px)",
        );
        table.style.columnGap = 5 / cols + "vw";
      }
      table.style.gridTemplateColumns = "repeat(" + cols + ",var(--w))";
      table.replaceChildren();
      for (let j = 0; j < start; j++) {
        for (const side of [0, 1]) {
          table.insertAdjacentHTML(
            "beforeend",
            g.pot[j][2]
              ? face(g.pot[j][side])
              : '<div class="card covered" role="img" aria-label="Face down">' +
                  back +
                  "</div>",
          );
          table.lastChild.style.gridArea = side + 1 + " / " + (j + 1);
        }
      }
      $("result").textContent = "War!";
      const counts = g.p.map((p) => p.length + cols - start);
      for (let col = start + 1; col <= cols; col++) {
        for (let side = 0; side < 2; side++) {
          addCard(side, col);
          counts[side]--;
          piles(...counts);
          $("detail").textContent =
            "Pot · " + (2 * (col - 1) + side + 1) + " cards";
          if (!(await wait(col === cols - 1 && side === 1 ? 650 : 340, token)))
            return;
        }
      }
      if (!(await wait(240, token))) return;
      const last = Array.from(table.querySelectorAll(".card")).slice(-2);
      last.forEach((c, i) => {
        c.outerHTML = face(pair[i]).replace(
          "role=",
          'style="grid-area:' + (i + 1) + " / " + cols + '" role=',
        );
      });
      if (!reduced.matches)
        for (const card of Array.from(table.querySelectorAll(".card")).slice(
          -2,
        ))
          card.animate(
            [{ transform: "rotateY(90deg)" }, { transform: "none" }],
            { duration: 370 / rate },
          );
      if (!(await wait(370, token))) return;
    }
    history.unshift([
      g.round + 1,
      label(pair[0]),
      label(pair[1]),
      g.twist ? "Twist · " : "",
      g.outcome ? "Draw" : g.winner == null ? "War" : g.winner ? "CPU" : "You",
      g.pot.length * 2,
    ]);
    if (history.length > 250) history.pop();
  }
  task = null;
  show();
  schedule();
}
function start(seed, practice = false) {
  task = null;
  play(false);
  demo = practice;
  game = new Game(
    seed,
    false,
    practice
      ? [
          ["D2", "S5"],
          ["D6", "C3", "H4"],
        ]
      : undefined,
  );
  history = [];
  $("seed").textContent = demo ? "Loop practice" : "Deal #" + seed;
  $("end").hidden = true;
  table.removeAttribute("style");
  $("modal").close();
  advance();
}
function dialog(content) {
  play(false);
  $("panel").innerHTML = content;
  $("modal").showModal();
}
$("close").onclick = () => $("modal").close();
$("auto").onclick = () => play(!playing);
$("flip").onclick = advance;
$("speed").onclick = () => {
  rate = rate === 4 ? 0.5 : rate * 2;
  $("speed").textContent = rate + "×";
  schedule();
};
$("end").onclick = () => {
  game.endLoop();
  table.querySelector(".hero span")?.remove();
  table.querySelector(".hero")?.classList.remove("hero");
  show();
};
$("replay").onclick = () => start(game.seed, demo);
$("newgame").onclick = $("seed").onclick = () => {
  dialog(
    '<h2>New game</h2><p>Shuffle a fresh deck or enter a deal number to replay a shuffle.</p><button id="shuffle">Shuffle & deal</button><form><input aria-label="Deal number" type="number" required min="0" max="4294967295" value="' +
      game.seed +
      '"><button>Deal</button></form><p>Try 98487 for an early War or 2 for a Twist of Fate. Explore repeating positions with a separate five-card practice deal.</p><button id="practice">Loop practice</button>',
  );
  $("shuffle").onclick = () =>
    start(crypto.getRandomValues(new Uint32Array(1))[0]);
  $("practice").onclick = () => start(0, true);
  document.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    start(+document.querySelector("input").value);
  };
};
$("past").onclick = () =>
  dialog(
    "<h2>History</h2><p>Rounds won · You " +
      game.wins[0] +
      " / CPU " +
      game.wins[1] +
      "<br>Wars " +
      game.wars +
      " · Twists " +
      game.twists +
      " · Largest pot " +
      game.big +
      '</p>Latest comparisons · You vs CPU<div id="log">' +
      history
        .map(
          ([n, a, b, t, w, p]) =>
            "<div>#" +
            n +
            "　" +
            a +
            " vs " +
            b +
            "　" +
            t +
            w +
            " · " +
            p +
            " cards</div>",
        )
        .join("") +
      "</div>",
  );
$("help").onclick = () =>
  dialog(
    "<h2>How to play</h2><p>Win all 52 cards. You play on the left, or the top row during War. Higher rank wins, aces high. Suits do not break ties. Collect the pot, then flip the next pair.</p><p>War! On a tie, each side places three face down and turns over a decider. Short piles reduce the number hidden for both. If you cannot start a War you lose. Both empty means a draw.</p><p>Twist of Fate · Tie on your last deciding card and you win the pot if your opponent still has cards. Otherwise ties repeat.</p><p>Use Auto play to watch. When a position repeats, keep watching or end as a draw. Replay restarts the same deal.</p>",
  );
const query = new URLSearchParams(location.search);
const requested = query.get("seed");
start(
  /^\d{1,10}$/.test(requested) && +requested <= 4294967295 ? +requested : 98487,
  query.has("practice"),
);
