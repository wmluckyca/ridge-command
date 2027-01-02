# Ridge Command credits

[wmluckyca](https://github.com/wmluckyca) created Ridge Command and its 12-mission Copper Ridge campaign. OpenAI Codex assisted with implementation, tests and documentation.

## Artwork and sound

- `web/campaign.js` defines the battlefields and mission objectives. The Canvas renderer draws the terrain in `web/terrain.js`, scenery in `web/landmarks.js` and units and buildings in `web/sprites.js`.
- The 12 previews in `web/atlas/` come from the game renderer. The README screenshot shows the mission selection screen.
- `Mac/icon.swift` draws the app icon with Core Graphics.
- `tools/make-effects.cjs` synthesizes the seven WAV effects in `web/audio/` from tones and noise.

## Design references

| Project | What informed Ridge Command |
| --- | --- |
| [OpenRA](https://www.openra.net/about/) | Unit experience and battlefield controls |
| [Crimson Tide](https://github.com/AscendRyan/opensource-rts-game) | Faction bonuses |
| [Red Alert Web](https://github.com/baiiab/red-alert-web) | Unit routing and special abilities |
| [RERA21](https://github.com/ra2web/RERA21) | Background on real-time strategy engines |
| [Electronic Arts’ Red Alert source release](https://github.com/electronicarts/CnC_Red_Alert) | Historical background on the genre |

Ridge Command is an independent project. The game uses its own implementation, maps, artwork and audio. It bundles no code or game assets from the projects above. Their names and trademarks belong to their respective owners. The references imply no affiliation or endorsement.
