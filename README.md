# Gel torso lab

A ballistic gel torso you can shoot, slice, stab, hit, blast or melt in the browser, with a scanned skeleton, organs and vessels inside and a high-speed camera that slows time on impact.

[Try it](https://gel-torso-lab.chain-48a.workers.dev/)

<img src="docs/torso.jpg" width="760" alt="Translucent amber gel torso on a black plinth, with skull, ribs, organs and vessels visible inside">

## How it works

- **Rendering** ([`public/shaders.js`](public/shaders.js)): one WebGL 2 fragment shader traces rays through signed-distance volumes. Light refracts at the gel surface, is absorbed and scattered by thickness, and casts a tinted shadow.
- **Physics** ([`public/sim.js`](public/sim.js)): drag-based ballistics, a temporary cavity that opens and collapses, Voronoi bone fracture, a damped elastic lattice for the gel, rigid bodies for pieces that are cut free, and blood that spurts, runs and pools.
- **Vitals** (also in `sim.js`): the torso breathes and has a pulse. Blood loss and damage to the heart, brain and lungs take it from Alive to Fading, Unconscious and Dead. Untick Alive in the settings for a plain dummy.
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

| Round | Depth | Widest cavity |
|---|---|---|
| 9 mm +P hollow point | 30 cm | 10.6 cm |
| 5.56 mm rifle | 36 cm | 13.9 cm |
| 12 ga slug | 36 cm | 13.0 cm |
| 12 ga buckshot, per pellet | 40 cm | 4.3 cm |

The constants were tuned to land near published 10% gelatin results. This is a simplified real-time model, not test data. Don't use it to choose ammunition or to judge injuries.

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
