# Hotwire Bay

**Dead Air** is a single-player, third-person driving mission set in an original coastal city. Vega has one chance to get a stolen recording on pirate radio. The car is up to you.

## Play offline

Open **index.html** in a browser with hardware acceleration and WebGL 2 enabled. Keep **assets/** next to it. Everything runs locally, including the fonts, music, and sound effects. Audio starts with your first key press or click.

Use a keyboard and mouse for the best experience. The game also shows on-screen buttons on touch displays. Play in landscape if you can. The chase includes flashing emergency lights and brief bright effects.

## Controls

| Input | On foot | In a car |
| --- | --- | --- |
| W / S | Walk forward or back | Accelerate or brake, then reverse |
| A / D | Strafe | Steer |
| Shift | Sprint | Use nitro while accelerating |
| Space | Jump | Handbrake for sharp turns |
| E | Steal or re-enter the nearest car | Exit at low speed |
| Drag the view | Look around | Orbit the car |
| Hold C | Look behind | Look behind |
| H | | Honk or toggle a cruiser's siren |
| R | | Return the car to the road |
| M or Esc | Pause, full map, audio controls, restart | Same |

You can also use the arrow keys. On foot, left and right rotate the view. Click the radar to open the map. Click the pause button or press Esc to open the menu.

## First run

- Walk up to any ride and press **E**. Parked cars, moving traffic, taxis, vans, and responding police cruisers are all fair game.
- Follow the gold line on the radar and the chevrons on the road. The gold diamond marks the destination. Brake before tight corners. The turn indicator shows how far it is to the intersection.
- The pink bar shows car condition. The blue bar shows nitro. Release Shift to recharge. You can switch cars without losing the mission.
- Theft and reckless driving bring the police. Keep moving if they box you in. To lose the stars, put distance between you and the patrols and stay clear until the escape meter fills.
- Keep the accelerator down on the causeway. If you miss the landing, you get another approach. After collecting the tape, you can retry from checkpoints if you are caught or wreck your car.
- After the broadcast, select **Free ride** to keep exploring. Reloading the page starts a fresh session.

## Assets and credits

All city geometry, characters, rigging, animations, vehicles, street signs, artwork, procedural textures, lighting, and game logic were created for this demo. The soundtrack and effects are synthesized with the Web Audio API. There are no downloaded 3D models, image assets, sound samples, or recordings.

| Component | Source | License |
| --- | --- | --- |
| Three.js 0.170.0 | [Three.js](https://github.com/mrdoob/three.js/tree/r170) | [MIT](assets/three-license.txt) |
| Barlow | [Fontsource](https://fontsource.org/fonts/barlow) | [SIL OFL 1.1](assets/barlow-license.txt) |
| Barlow Condensed | [Fontsource](https://fontsource.org/fonts/barlow-condensed) | [SIL OFL 1.1](assets/barlow-condensed-license.txt) |
| Racing Sans One | [Fontsource](https://fontsource.org/fonts/racing-sans-one) | [SIL OFL 1.1](assets/racing-sans-one-license.txt) |
| Archivo Black | [Fontsource](https://fontsource.org/fonts/archivo-black) | [SIL OFL 1.1](assets/archivo-black-license.txt) |
| Permanent Marker | [Fontsource](https://fontsource.org/fonts/permanent-marker) | [Apache 2.0](assets/permanent-marker-license.txt) |

The WOFF2 files come from the Latin subsets in Fontsource 5.3.1. Three.js is bundled in **assets/game.js**. The build tool is [esbuild 0.28.2](https://github.com/evanw/esbuild/tree/v0.28.2), licensed under MIT.

## Optional development build

The playable version is already built. Source modules live in **src/**. With Node.js and npm installed, run `npm ci` followed by `npm run build` from the project folder to rebuild the JavaScript bundle. CSS and fonts are loaded directly from **assets/**.

