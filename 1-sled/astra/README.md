# Tube Rush

Double-click **index.html** to ride. Keep the **assets** folder next to it. The game runs offline in a modern browser with WebGL 2 and hardware acceleration. It needs no installation, login or server.

## Controls

| Action | Keyboard | Mouse or touch |
| --- | --- | --- |
| Start | Space or Enter | Start Run |
| Steer | Left / Right or A / D | Hold either half of the slope. Slide across the middle to change sides. |
| Jump | Space, Up or W | Tap Jump on a touchscreen |
| Retry during a crash | Space or Enter | Tap the slope |
| Restart at any time | R | Pause, then Restart Run |
| Pause or resume | P or Escape | Pause or Resume |
| Toggle sound | M | Speaker button |
| Toggle fullscreen where supported | F | Fullscreen button on the start, pause or results screen |

## Riding the mountain

Your distance stops at the first collision. The gold trophy shows your best distance. Your browser stores the record and mute setting locally when storage is available. A different browser, a private session or a new file location may have its own record.

- Hold straight for the opening jump. Later runs keep the opening stretch familiar and remix the obstacles farther downhill.
- Aim for the chevrons. Ramps launch you automatically. Landing a trick, hopping cleanly over a skier or snowman, or passing close to danger earns a burst of speed. Steer around fir trees.
- The gates count off every 100 m. A gold line and two BEST signs mark a previous record of at least 16 m.
- Crashing launches the rider and tube separately. The rider can take out more obstacles while tumbling. Retry as soon as the prompt appears, or stick around for the landing.

## Credits and licenses

All models, terrain, snow textures, animation, graphics and effects were made for Tube Rush. The game creates the music, wind, carving sounds and impacts with Web Audio. No external models, textures, sound recordings or music tracks are used.

| Component | Source | License |
| --- | --- | --- |
| Three.js 0.174.0, including the rounded box geometry and geometry merging helpers | [three.js r174](https://github.com/mrdoob/three.js/tree/r174) | [MIT](assets/three-LICENSE.txt) |
| Barlow ExtraBold and Black Italic, Latin WOFF2 | [Barlow](https://github.com/jpt/barlow) via [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/barlow/v/5.3.1) | [SIL Open Font License 1.1](assets/barlow-LICENSE.txt) |
| Anton Regular, Latin WOFF2 | [Anton](https://github.com/googlefonts/AntonFont) via [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/anton/v/5.3.1) | [SIL Open Font License 1.1](assets/anton-LICENSE.txt) |

## Source

The editable JavaScript lives in `assets/src/`. The HTML loads the prebuilt classic script `assets/rush.js`, including Three.js, so it works on a local file URL. The layout and controls are in `index.html` and `assets/style.css`.

The simulation uses a fixed 120 Hz step. Fifteen constrained points drive the rider's torso, head and limbs after impact. The renderer streams 48 m terrain sections and reuses scenery meshes.

Only developers changing the JavaScript need a build. To recreate the bundle with Node.js and [esbuild 0.25.5](https://github.com/evanw/esbuild/tree/v0.25.5), run these commands from the game folder.

```sh
npm install --no-save --no-package-lock three@0.174.0 esbuild@0.25.5
npx --no-install esbuild assets/src/main.js --bundle --minify --target=es2020 --legal-comments=none --outfile=assets/rush.js
```
