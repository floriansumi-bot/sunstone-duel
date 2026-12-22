# Sunstone Duel

A two-player card game in the browser: Open Quest, rules and cards v0.5.

**Play:** https://floriansumi-bot.github.io/sunstone-duel/

Open a table, send your friend the link or the 5-letter code, and both press Start. No account is needed.
You can also play the computer: easy, medium or hard.
Before each game you can turn the tutorial on or off: it explains each part of the game once, when it first comes up.
It plays in English or French (first screen, or Menu during a game). Two friends can each use their own language at the same table.
Moves travel through public MQTT relays (HiveMQ, EMQX, Mosquitto, Eclipse).

There is no build step: every push to `main` updates the site.

| File | What it holds |
| --- | --- |
| `cards.js` | every card, hero, monster and Location, in English |
| `cards-fr.js` | the French name and text of each card. When a card changes, change both files |
| `fr.js`, `lang.js` | the French buttons, messages and rule words, and the language switch |
| `art/`, `art/hd/` | the paintings and the wood of the table: small for phones, full size for computers |
| `lanterns.js` | the two lanterns of the table, built in code |
| `tutor.js` | the tutorial: each lesson and the moment it appears (French in `fr.js`) |
| `engine.js` | the rules |
| `ai.js`, `ai-worker.js` | the computer opponent and its three levels |
| `view.js` | the animation of each event |
| `gl.js`, `mesh.js` | the 3D table, light, mist and models |
| `net.js` | online play |

The French links are `?lang=fr`; `?lang=en` forces English.
