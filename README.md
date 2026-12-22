# Sunstone Duel

A two-player card game in the browser: Open Quest, rules and cards v0.4.

**Play:** https://floriansumi-bot.github.io/sunstone-duel/

Open a table, send your friend the link or the 5-letter code, and both press Start. No account is needed.
You can also play the computer: easy, medium or hard.
Moves travel through public MQTT relays (HiveMQ, EMQX, Mosquitto, Eclipse).

There is no build step: every push to `main` updates the site.

| File | What it holds |
| --- | --- |
| `cards.js` | every card, hero, monster and Location |
| `engine.js` | the rules |
| `ai.js`, `ai-worker.js` | the computer opponent and its three levels |
| `view.js` | the animation of each event |
| `gl.js`, `mesh.js` | the 3D table, light, mist and models |
| `net.js` | online play |
