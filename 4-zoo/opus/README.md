# XENOPARK — the Interstellar Zoo

*A zoo so good that even aliens queue up for it — and to them, the elephant is the exotic one.*

A 3D zoo that runs in the browser: open `index.html` and a 60-second guided tour starts right away.
Press **C** at any time to leave the tour and walk around on your own; press **C** again to rejoin the tour.

![preview](assets/preview.jpg)

## How to run

- Double-click `index.html` (Chrome, Edge or Firefox). You need an internet connection, because three.js is loaded from a CDN.
- If your browser blocks local files, serve the folder instead, e.g. `python -m http.server`, and open `http://localhost:8000`.
- Sound is generated live with WebAudio. Browsers only allow it after your first click or key press.

## Controls

| Key | Action |
|---|---|
| **C** | Switch between the guided tour and free walking |
| **W A S D** / arrow keys | Walk (arrow keys ← → turn) |
| Mouse | Look around (click the scene to capture the mouse, Esc to release; dragging also works) |
| **Shift** | Run |
| **F** | Take a photo with flash. The Lumenjellies will eat it, and the Gawk squints. |
| **M** | Mute or unmute |
| **R** | Restart the tour (while touring) |

## The tour (60 s)

The camera starts in the queue of alien tourists at the entrance gate. It then walks the ring path past all nine enclosures and ends at the hologram fountain in the central plaza. A progress bar shows where you are, and an info card shows each enclosure's sign. A small "director" times the tour so the best moments happen while the camera is watching:

- the Gravitoad catches a meteorite and burps everyone into the air,
- the Fish-o-Matic drone drops lunch for the penguins,
- the Gawk gets its lightning lunch,
- the Prismoth sings and the flamingos next door start their synchronized dance,
- a tourist's camera flash gets eaten by the Lumenjellies.

When the tour finishes, it loops.

## The enclosures

### Earth animals
Their signs are written for alien visitors.

1. **African Elephants** (mother and calf). They eat hay with the trunk, drink and spray water over themselves, and trumpet. They come to the fence to sniff the visitor. When the neighbouring Gravitoad burps, they float up, land and trumpet in protest.
2. **Emperor Penguins.** They waddle, belly-slide, swim and porpoise in the pool. They rush for fish dropped by the drone and crowd the fence begging when you come close. They watch meteorites fly over to the Gravitoad.
3. **Giraffes.** They browse acacia canopies with their purple tongue, and lean their necks over the fence toward you. Now and then they stare across at the Gawk; long necks stick together.
4. **Flamingos.** They filter-feed upside-down in the pond, sleep on one leg with the head tucked in, and shuffle away if you get too close. When the Prismoth next door sings, the whole flock does its synchronized marching and head-flagging display.

### Invented alien species
Each sign gives the name, home planet, diet and why it is dangerous.

5. **Gravitoad** (*Bufo singularis*). Home: a moon of neutron star PSR B1257+12. A huge glowing toad with its own little asteroid belt, plus a tourist who has been orbiting it since Tuesday. It catches meteorites with a 30 m tongue. After a meal its burp creates a gravity well: rocks, neighbouring animals, alien visitors and *you* float up. If you stand close, it licks the force field (the ripple is visible).
6. **Gawk** (*Tripodus megaoculus*). Home: Kepler-1649c, the Storm Plains. A three-legged walker with procedural inverse-kinematics stepping and one giant eye on a long neck. It eats lightning from a Tesla coil. The eye follows you everywhere. When you are far away, it stares at the Peekaboons next door, which freezes them.
7. **Peekaboons** (*Quantumus nonobservatus*). Home: Schrödinger's Rest (probably). Quantum fluffballs that **only move when nobody is looking**, whether that is you (the centre of your view) or the Gawk's eye. Look away and they creep up to the force field right in front of you. Look back and they freeze mid-hop, with only their pupils following you. They eat lost socks from a pile.
8. **Prismoth** (*Gastropoda crystallina*). Home: Geode Prime, a hollow quartz planet. A crystal-backed slug that leaves a glowing trail and munches boulders, which shrink and later regrow. It sings at 41 kHz; the song makes visible sound waves, starts the flamingo dance and excites the Lumenjellies. If you come too close it turns red and pulls in its eye stalks.
9. **Lumenjelly** (*Noctimedusa photophaga*). Home: Nebulon-9, a gas giant's cloud tops. Floating jellyfish that swim by pulsing. They **eat light**: a jelly drifts to a lamp and drains it dark through a glowing beam, then slowly turns from cyan to molten gold. Camera flashes are snacks. They gather and pulse in sync to greet you.

### The alien visitors
About 50 alien tourists of six body types:

- they arrive by UFO,
- they queue at the gate under a "3 light-minutes" wait sign,
- they pass the turnstiles, visit enclosures and take flash photos,
- they chat in speech bubbles,
- they float away during gravity burps,
- they eventually beam back up to their saucers.

The most exotic animal for them is **you**. Walk up to one and it will point, take your picture and say something like *"Look! A wild HUMAN!"*

## Tech

- A single `index.html` using **three.js r170** (ES modules from jsDelivr), with UnrealBloom post-processing, soft shadows and ACES tone mapping.
- All 3D models are built procedurally in code from primitives:
  - every animal, alien and visitor,
  - the UFOs, the mothership and the ringed planet,
  - trees, buildings and signs.
- All textures are drawn at runtime on `<canvas>`, including grass, stone, giraffe spots, Gravitoad skin and sign boards.
- All sounds are synthesised at runtime with WebAudio, including:
  - the elephant trumpet,
  - penguin squawks and the Gravitoad croak,
  - the lightning crackle and the Prismoth song,
  - camera shutters and alien chatter,
  - wind and birds.
- Behaviour uses a small state machine per species, plus an event bus for neighbour reactions (`gravity`, `zap`, `song`, `flash`). Every creature also checks the visitor's position and view direction.

## Sources and licences

| Asset | Source | Licence |
|---|---|---|
| three.js r170 (core, EffectComposer, RenderPass, UnrealBloomPass, OutputPass) | https://threejs.org via https://cdn.jsdelivr.net/npm/three@0.170.0/ | MIT |
| 3D models, textures, sounds | Created procedurally in code for this project; no external files | — |
| Fonts | System fonts (Segoe UI / system-ui, Georgia) | — |

No third-party models, textures or audio files are used. `assets/preview.jpg` is a screenshot of the zoo itself.
