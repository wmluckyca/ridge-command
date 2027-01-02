# Ridge Command credits

[wmluckyca](https://github.com/wmluckyca) created Ridge Command and its 18-mission Copper Ridge campaign. OpenAI Codex assisted with implementation, tests and documentation.

## Artwork and sound

- `web/campaign.js` defines the battlefields and mission objectives. The Canvas renderer draws the terrain in `web/terrain.js`, scenery in `web/landmarks.js` and units and buildings in `web/sprites.js`.
- `web/navy.js` adds the naval maps, missions and fleet tactics. `web/naval-art.js` draws ships, coastal defenses and shoreline scenery.
- The 18 previews in `web/atlas/` come from the game renderer. The README screenshots, animated preview and gameplay video show Ridge Command running in WebKit. The demo pairs excerpts from all six naval missions on Regular difficulty with the game's sound effects.
- `Mac/icon.swift` draws the app icon with Core Graphics.
- `tools/make-effects.cjs` synthesizes the eleven WAV effects in `web/audio/` from tones and noise.

## Design references

| Project | What informed Ridge Command |
| --- | --- |
| [OpenRA](https://www.openra.net/about/) | Unit experience and battlefield controls |
| [Crimson Tide](https://github.com/AscendRyan/opensource-rts-game) | Faction bonuses |
| [Red Alert Web](https://github.com/baiiab/red-alert-web) | Unit routing and special abilities |
| [RERA21](https://github.com/ra2web/RERA21) | Background on real-time strategy engines |
| [Electronic Arts’ Red Alert source release](https://github.com/electronicarts/CnC_Red_Alert) | Historical background on the genre |

Ridge Command is an independent project. The game uses its own implementation, maps, artwork and audio. It bundles no code or game assets from the projects above. Their names and trademarks belong to their respective owners. The references imply no affiliation or endorsement.
