# Asset prompts — Truck & Racer Party

Every prompt below starts with the same **house style** line so all assets look like one cohesive game. Paste `house style + asset prompt` into the generator.

**House style (prefix on every prompt):**

> Flat, bold children's cartoon illustration in the style of a preschool TV show (think Blaze and the Monster Machines). Thick dark outlines, bright saturated primary colors, simple rounded shapes, friendly and cheerful, no gradients, no photorealism, no text, no background scenery unless specified, subject centered, isolated on a fully transparent background. Output as PNG with alpha, no drop shadows.

**Global specs:** PNG-24 with transparency (or WebP), exported at 2× for retina, named exactly as listed, placed in `assets/`. Keep the largest dimension as given.

**Diffusion-generator note:** image models can't emit true alpha — they paint a solid fake background instead. The house-style prompt asks for a flat single-color background so the pipeline can key it out: run every generated PNG through `node tests/key-bg.js <file> <out> [tolerance]` (default tolerance 40; use ~70 when the model sneaks in gradients) before putting it in `assets/`. `node tests/check-alpha.js <file>` confirms a file has real transparent pixels.

---

## 1. Logo / title art

- **File:** `assets/logo.png` — 1024×256
- **Prompt:** house style + "A friendly red monster truck with huge chunky knobby tires and small orange flame decals on its side, viewed from the side, speeding left-to-right with tiny dust puffs behind it. Composed as a wide horizontal banner with lots of empty transparent margin for a title text overlay. No text in the image."

## 2. Menu card art (4 assets)

All 512×512, square, transparent.

- **File:** `assets/card-rally.png` — house style + "A big red cartoon monster truck with oversized wheels driving over a rolling brown mud hill, mid-hop, mud splashes flying, on a light sky-blue backdrop panel."
- **File:** `assets/card-garage.png` — house style + "A blue cartoon racecar in a clean child-friendly garage bay, surrounded by simple floating paint-swatch circles, a wrench, and a tire. Bright, playful, no text."
- **File:** `assets/card-colors.png` — house style + "Six big glossy round orbs in red, blue, yellow, green, orange, and purple arranged loosely, one of them highlighted with a comic sparkle."
- **File:** `assets/card-smash.png` — house style + "A cartoon monster truck smashing through a wooden crate and traffic cones, with starburst impact shapes and confetti bits flying."

## 3. Truck sprites (garage customization parts)

- **File:** `assets/body-red.png`, `body-blue.png`, `body-yellow.png`, `body-green.png`, `body-orange.png`, `body-purple.png` — each 1024×384
  - **Prompt:** house style + "Side-view cartoon car body only (no wheels, no background): simple rounded body with small cabin and light-blue window, facing right. Base color: <color>. Flat, thick outline. Keep exact same shape for every color variant."
  - Note: generate one, then re-run the same prompt with each color to keep silhouettes consistent.
- **File:** `assets/wheel-big.png` — 512×512
  - **Prompt:** house style + "A single oversized monster-truck wheel, straight-on view: fat black knobby tire, light grey round hub with five spokes. Symmetrical, centered."
- **File:** `assets/wheel-small.png` — 384×384
  - **Prompt:** house style + "A single small racecar wheel, straight-on view: black tire, light grey hub with four spokes. Symmetrical, centered."
- **File:** `assets/decal-flames.png` — 512×256
  - **Prompt:** house style + "A side flame decal stripe for a car: three jagged orange-and-yellow flame tongues pointing backward, meant to be layered onto a car body. Flat, no background."
- **File:** `assets/decal-wing.png` — 384×256
  - **Prompt:** house style + "A small cartoon spoiler wing for a racecar: dark navy horizontal wing plate on one vertical strut, side view, meant to be layered onto the rear of a car body. Flat, no background."

## 4. Game backgrounds (seamless horizontal tiles)

All 1024×768, must tile seamlessly left-to-right (state this in the prompt), no foreground objects.

- **File:** `assets/bg-rally.png` — house style + "Seamlessly tileable horizontal band: flat pale sky-blue upper half, rolling mud-brown ground lower third with a slightly wavy top edge. Very simple, no details."
- **File:** `assets/bg-garage.png` — house style + "Seamlessly tileable horizontal band: light grey concrete floor lower third, pale blue-grey wall upper two-thirds, one row of simple tool silhouettes far in the background, minimal."
- **File:** `assets/bg-colors.png` — house style + "Seamlessly tileable soft cream panel with faint pale polka dots, flat and very simple."
- **File:** `assets/bg-smash.png` — house style + "Seamlessly tileable horizontal band: pale sky upper half, dark grey asphalt road lower third with small yellow dashes along its center, simple."

## 5. Obstacle sprites

All transparent, centered, drawn straight-on side view, facing viewer.

- **File:** `assets/ob-crate.png` — 256×256 — house style + "A simple wooden crate with cross-brace boards, warm brown, kid-friendly rounded corners."
- **File:** `assets/ob-cone.png` — 256×256 — house style + "A bright orange traffic cone with one white stripe, slightly chubby and cute."
- **File:** `assets/ob-balloon.png` — 256×256 — house style + "A single round party balloon (choose a bright color), short string hanging down."
- **File:** `assets/ob-ramp.png` — 256×128 — house style + "A small drive-up ramp wedge on dirt, side view, dark brown, flat, for a truck to hop off."

## 6. Color orbs (Color Race)

Six 256×256 transparent sprites, identical shape, same size:

- **Files:** `assets/orb-red.png`, `orb-blue.png`, `orb-yellow.png`, `orb-green.png`, `orb-orange.png`, `orb-purple.png`
- **Prompt:** house style + "One perfectly round glossy orb, centered, exactly 220px diameter, color <color>, thin dark outline, tiny white highlight spot upper-left."

## 7. UI icons

- **File:** `assets/icon-star.png` — 256×256 — house style + "A chunky five-pointed gold star, slightly tilted, kid-friendly, for a rewards counter."
- **File:** `assets/icon-home.png` — 256×256 — house style + "A tiny cute house icon with rounded roof, flat, for a home button. Simple, no text."
- **File:** `assets/pow-burst.png` — 512×256 (optional) — house style + "An empty comic starburst shape in yellow with thick dark outline, no text inside, meant as a backdrop for impact words."

---

## Integration notes

- Sprites are dropped into the canvas via `drawImage` at runtime sizes scaled from `env.s` (the shared car-size unit in `js/engine.js`); keep source sizes as specified so 2× exports stay crisp.
- Garage recoloring works by swapping body sprite files; wheels/flames/wing are separate layered parts so the existing toggle logic stays intact.
- Backgrounds must tile seamlessly — the games pan them horizontally.
- Keep the current programmatic `drawCar` as fallback if an asset is missing, so the game runs before assets arrive.
