# War · Premium Dark

**[▶ Play War in your browser](https://war-premium-dark.bouncyplum32.chatgpt.site/)**

Anyone with the link can play. No account or installation required. [Try a Twist of Fate](https://war-premium-dark.bouncyplum32.chatgpt.site/?seed=2) or [practice loops](https://war-premium-dark.bouncyplum32.chatgpt.site/?practice).

## Local development

Playtest build 1.0.0-rc.1 from Card Game Factory RUN-0001. Serve with `python3 -m http.server 3000 --directory web` and open http://localhost:3000/ in a browser. No build tools, runtime packages or external assets are needed.

The first visit opens deal 98487 with a natural King of Hearts and a War on round two. Collect, flip, and reveal the War. New game offers a fresh random shuffle, numbered deals and a five-card loop practice fixture. Replay repeats the current deal. History retains the latest 250 comparisons. Browser autoplay keeps loops going until End as draw.

## Verification

Run `node verify.mjs` with Node 24 to regenerate results.json. It covers short piles, chained Wars, terminal states, payout order and three complete loop passes, including deliberate divergence. For every step in seeds 1–1000 it checks card conservation. Run `python3 browser_test.py` with the server running, Python Playwright and Chromium installed. This compares each visible pair in two full deals to headless engine output.

The engine uses ascending club, diamond, heart and spade decks, Mulberry32, Fisher-Yates and alternating deals. The browser and simulator call the same flip, War and collection transitions. The browser provides an independent pacing layer. Rules, design and production provenance live in .factory.

## Artwork

52 static SVG faces rendered from @letele/playing-cards 0.1.0 (Adrian Kennard designs, CC0, see web/cards/LICENSE). The celestial back, star field and interface derive from the approved factory prototype.
