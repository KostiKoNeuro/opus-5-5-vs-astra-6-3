# TUBE RUSH! — the snow tube wipeout machine

An arcade 3D browser game: you ride a snow tube down an endless, winding mountain valley,
faster and faster, through fir trees, snowmen, rocks, ramps, careless skiers and the occasional yeti.
Hit something and the hero goes full ragdoll.

**Play:** open `index.html` in a modern desktop or mobile browser (Chrome / Edge / Firefox / Safari).
No build step and no assets folder. The only network requests are the Three.js module from a CDN and
the title font from Google Fonts. You can also serve the folder locally, e.g. `python -m http.server`.

## Controls

| Action | Keyboard | Touch / mouse |
| --- | --- | --- |
| Steer | ← → or A D | hold the left / right half of the screen |
| Tuck (go faster) | ↑ or W | – |
| Brake (dig your heels in) | ↓ or S | – |
| Start / ride again | Space, Enter or R | tap / click |
| Mute | M | 🔊 button |

In the air, steering spins the tube, so you can land 360s and 720s.

## What's in it

- **Speed:** the target speed climbs with distance (about 80 km/h at the start, 170+ km/h deep in a run). Steep sections are
  faster. FOV widening, camera shake, anime speed lines, snow spray, wind noise and a carved trail in the snow all sell the speed.
- **Ragdoll crashes:** the hero is a position-based (Verlet/PBD) ragdoll: 15 joints plus a scarf, with distance and anti-fold
  constraints, snow friction, bounces, and collisions with trees and rocks. While riding the same rig is driven kinematically
  (IK arms and legs), so the hand-off to the ragdoll is seamless: the body keeps its momentum, the legs snag, and the hero
  cartwheels, wraps around tree trunks and somersaults over snowmen.
- **Everything reacts:** trees shake and dump snow, snowmen explode into rolling snowballs (with hat, carrot and stick arms),
  skiers turn into ragdolls themselves and lose their skis and poles, the tube bounces off on its own, and the yeti cheers and
  throws you into the sky.
- **Crash slow-mo and crash cam:** the first moments of a crash play in slow motion. Trees and snowmen that would block the
  view of the hero shrink out of the way.
- **Distance in metres and your record** are always on screen, with a progress bar towards your best. A red **"BEST … M" gate**
  marks your record on the slope, and passing it triggers a fanfare.
- **Instant restart:** Space / tap is accepted about half a second after a crash. Every run is a new procedurally generated course.

### Surprises
- **Wipeout judges:** HELGA, SVEN and THE YETI score every crash out of 10, based on airtime, flips, bounces, tumble distance
  and speed ("LEGENDARY YARD SALE!"). The yeti judge is… unreliable.
- **Crash polaroid:** a snapshot of the moment of impact is developed on a polaroid with a sarcastic caption.
- **Day → sunset → night:** the further you get, the later it gets: golden hour around 1 km, pink sunset around 2 km, and
  a starry moonlit night past 3 km.
- **The Yeti:** a rare roaming yeti past ~450 m. Hit it and you get *YEETED*.
- **TIMBER!** Hit a fir tree hard enough and it wobbles, then topples down the slope in a cloud of snow.
- **Knocked-out face:** crashed riders (and skiers) get cartoon X-eyes and a gaping mouth.
- **Near-miss combos:** chain close calls for "CLOSE! x3".
- Dizzy stars spin over the hero's head after the crash, the hero yells "wheee" on big jumps, near misses get "CLOSE!" pop-ups,
  milestone banners mark every 250 m, and a sad trombone plays when you don't beat your record.

## Tech

- `index.html` contains everything: HTML/CSS HUD plus one ES-module script.
- [three.js](https://threejs.org/) r160 from the jsDelivr CDN.
- All 3D models (hero, tube, fir trees, snowmen, skiers, yeti, ramps, rocks, mountains) are built procedurally from
  Three.js primitives in code. No model files.
- All textures (tube stripes, banners, polaroid, snowflakes) are drawn at runtime on `<canvas>`.
- All sound effects and the chiptune music are synthesized live with the Web Audio API (oscillators, filtered noise and formant
  "voices"). No audio files.
- Records are stored in `localStorage` (`tuberush_best`).

## Third-party sources & licenses

| What | Source | License |
| --- | --- | --- |
| three.js 0.160.0 (rendering library) | https://github.com/mrdoob/three.js, loaded from https://cdn.jsdelivr.net/npm/three@0.160.0/ | MIT |
| "Luckiest Guy" font by Astigmatic | https://fonts.google.com/specimen/Luckiest+Guy, loaded from Google Fonts | SIL Open Font License 1.1 |

No other external models, textures or sounds are used. Everything else is original and generated in code.
