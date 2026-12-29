# Gel torso lab

A ballistic gel torso you can shoot, slice, stab, hit, blast or melt in the browser, with a scanned skeleton, organs and vessels inside and a high-speed camera that slows time on impact.

[Try it](https://gel-torso-lab.chain-48a.workers.dev/)

<img src="docs/torso.jpg" width="760" alt="Translucent amber gel torso on a black plinth, with skull, ribs, organs and vessels visible inside">

## How it works

- **Rendering** ([`public/shaders.js`](public/shaders.js)): one WebGL 2 fragment shader traces rays through signed-distance volumes. Light refracts at the gel surface, is absorbed and scattered by thickness, and casts a tinted shadow.
- **Physics** ([`public/sim.js`](public/sim.js)): drag-based ballistics, a temporary cavity that opens and collapses, Voronoi bone fracture, a damped elastic lattice for the gel, rigid bodies for pieces that are cut free, and blood that spurts, runs and pools.
- **Vitals** (also in `sim.js`): the torso breathes and has a pulse. Blood loss and damage to the heart, brain and lungs take it from Alive to Fading, Unconscious and Dead. A hit to the heart puts it out of rhythm: pressure collapses within seconds, while a heavy blow to the chest can stun the heart and let it recover. Untick Alive in the settings for a plain dummy.
- **App** ([`public/app.js`](public/app.js)): camera, tools, slow-motion timing, readout, sound and automatic resolution scaling.

There is no build step and there are no dependencies.

## Run it

```sh
npx serve public
```

It needs WebGL 2 with half-float render targets, which current desktop and mobile browsers have.

## Deploy

The site is static files served by a Cloudflare Worker, configured in [`wrangler.jsonc`](wrangler.jsonc).

```sh
npx wrangler deploy
```

## Ballistics

Average depth in plain gel, with bones and organs left out:

| Round | Energy | Depth | Widest cavity |
|---|---|---|---|
| .22 LR | 168 J | 38 cm | 3.2 cm |
| 9 mm +P hollow point | 563 J | 30 cm | 10.6 cm |
| .45 ACP hollow point | 523 J | 32 cm | 9.3 cm |
| .44 Magnum hollow point | 1,442 J | 49 cm | 12.0 cm |
| 5.56 mm | 1,730 J | 36 cm | 13.9 cm |
| 7.62 x 39 mm | 2,045 J | 89 cm | 13.4 cm |
| .308 Winchester | 3,352 J | over 1 m | 16.4 cm |
| .50 BMG | 16,634 J | over 1.5 m | 24.1 cm |
| 12 ga birdshot, 40 pellets shown | 249 J | 10 cm | 1.9 cm per pellet |
| 12 ga 00 buckshot, 9 pellets | 2,520 J | 40 cm | 4.3 cm per pellet |
| 12 ga slug | 2,962 J | 36 cm | 13.0 cm |

The 9 mm, 5.56 mm, slug and 00 buckshot constants were tuned to land near published 10% gelatin results. The .45, .44, 7.62 x 39 mm and birdshot rows were only compared loosely with the few figures found. The .22, .308 and .50 rows are estimates that have not been checked against tests. A real birdshot shell holds several hundred pellets, so its energy here is only a fraction of the real load.

This is a simplified real-time model, not test data. Don't use it to choose ammunition or to judge injuries.

## Rebuild the anatomy

`public/anatomy.txt` is generated. To rebuild it, install `numpy`, `scipy` and `open3d`, then from `tools/`:

```sh
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/Kevin-Mattheus-Moerman/BodyParts3D bp
git -C bp show HEAD:assets/BodyParts3D_data/parts_list_e.txt > parts.txt
git -C bp ls-tree -r HEAD --name-only | grep -i '\.stl$' > stl.txt
python3 sel.py
(cd bp && git checkout HEAD -- $(cat ../want.txt))
python3 bake1.py && python3 bake2.py && python3 pack.py
```

If the file size changes, update `total` in `public/app.js`.

## Credits and licences

The anatomy comes from BodyParts3D, © The Database Center for Life Science, licensed under [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). `public/anatomy.txt` is a voxelised adaptation of it, with skull gaps filled and generated surface vessels added, and is shared under the same licence. Keep this credit if you reuse it.

No licence has been chosen for the code yet.

Inspired by [Dummy Lab](https://andreasstrom23-rgb.itch.io/dummy) by Andy ([@Anstr98](https://x.com/Anstr98)).
