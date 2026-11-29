# Truck & Racer Party 🚚

A tiny, tap-only game collection for a 3-year-old who loves monster trucks, racecars, Hot Wheels, and Blaze. No reading required — big buttons, funny sounds, and a friendly voice that cheers every win. Stars are kept between sessions.

## The four games

| Game | How to play |
|---|---|
| **Mud Rally** | Tap to rev and drive over mud hills. Hit a jump ramp, land with a BOOM, earn a star. |
| **Garage** | Pick a color, big wheels, flames, and a wing. Press GO! to test-drive your rig. |
| **Color Race** | A voice says "Find BLUE!" — tap the matching orb. Wrong colors are named so you learn them. |
| **Smash!** | Tap crates, cones, and balloons to smash them with the truck. Zero losing, all boom. |

## Tech

- Plain HTML + Canvas, no build step, no dependencies.
- Sprites load automatically from `assets/` (see [ASSET_PROMPTS.md](ASSET_PROMPTS.md)); any asset that isn't there yet falls back to programmatic canvas drawing, so the game runs fine before the artwork arrives. `tests/make-test-png.js` writes placeholder PNGs for testing the sprite path.
- Generated PNGs get background-keyed with `tests/key-bg.js` (diffusion models paint fake backgrounds instead of emitting alpha); `tests/check-alpha.js` verifies a file has real transparent pixels.
- Sounds via Web Audio, voice via the browser's speech synthesis.
- Fully responsive: the canvas rescales to phone, tablet, or desktop with retina (devicePixelRatio) support.
- Touch and mouse both work; `100dvh` layout keeps it in the viewport on phones.

## Run it

Any static server works — just open `index.html` from this folder, for example:

```powershell
python -m http.server 8123
```

Then open `http://localhost:8123`.

## Host on GitHub Pages

Settings → Pages → source: `main` branch (root). Then the game is available at your repo URL, and a kid can play it on any phone or tablet browser with the link.

Notes: audio and speech start after the first tap (browser autoplay rules). Speech voices vary by device — Chrome on Android and Safari on iOS both have nice ones.

## License

MIT
