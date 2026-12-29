# Gel torso lab

A ballistic gel torso you can shoot, slice, stab, hit, blast or melt in the browser, with a scanned skeleton, organs and vessels inside and a high-speed camera that slows time on impact.

[Try it](https://gel-torso-lab.chain-48a.workers.dev/)

<img src="docs/torso.jpg" width="760" alt="Translucent amber gel torso on a black plinth, with skull, ribs, organs and vessels visible inside">

## How it works

- **Rendering** ([`public/shaders.js`](public/shaders.js)): one WebGL 2 fragment shader traces rays through signed-distance volumes. Light refracts at the gel surface, is absorbed and scattered by thickness, and casts a tinted shadow.
- **Physics** ([`public/sim.js`](public/sim.js)): drag-based ballistics, a temporary cavity that opens and collapses, Voronoi bone fracture, a damped elastic lattice for the gel, rigid bodies for pieces that are cut free, and blood that spurts, runs and pools.
- **Vitals** (also in `sim.js`): the torso breathes and has a pulse. Blood loss and damage to the heart, brain and lungs take it from Alive to Fading, Unconscious and Dead. A hit to the heart puts it out of rhythm: pressure collapses within seconds, while a heavy blow to the chest can stun the heart and let it recover. After an arrest it passes out in about 9 seconds and is dead after 4 minutes. Blood loss depends on the size of the vessel that was hit, and can't exceed what a heart can pump (5 L a minute at rest, 8 L at its hardest). Pressure and alertness fall at the usual clinical thresholds, from about 30% lost. Without a brain the heart keeps beating for a while. The spinal cord runs in the canal found in the scan: cut it low and the legs are paralysed, at chest height blood pressure also drops, and high in the neck breathing stops and oxygen runs out over a few minutes. A hole in a lung collapses that side only, so one is survivable and two are not. "Sped up" in the settings shortens the bleeding and the wait. Most wounds well up and run. Only a cut artery or the heart spurts, in time with the pulse. The puddle is sized from the blood lost, about 2.5 mm deep. "Real" shows the true amount, "Lots" twice as much and "Flood" four times. Untick Alive in the settings for a plain dummy.
- **Neck** (in [`public/pose.js`](public/pose.js)): a curved column. Slices through it pass behind the jaw, so skull, face and jaw move as one solid piece and only the neck bends. The chin comes to rest on the chest.
- **Running blood** ([`public/film.js`](public/film.js)): a map of the skin with cells of about half a millimetre holds how thick the film is. Beads leave a wound, run downhill, keep to the channel the first one made, thin out behind them and drip off overhangs.
- **Swung tools** ([`public/club.js`](public/club.js)): a bat, a hammer, a sledgehammer and an axe, each with its own mass, speed and contact area. Force builds against the gel until it passes what the bone underneath can take (about 1.3 kN for a collarbone, 5 kN for the skull). A broken bone stays pushed in, skin over bone splits, and an axe is slowed by how much bone lies along its edge.
- **Bone** (also in `club.js`): bone slows a bullet far more than gel does, and breaks up over a distance set by the bullet's energy when it gets there. A long bone shatters along its shaft.
- **Skull** (also in `club.js`): a cavity inside the closed skull loads all of it at once. The energy left inside sets how far cracks run from the entry and exit holes, and above about 650 J the exit side blows open.
- **Posture** ([`public/pose.js`](public/pose.js)): it shifts its weight, looks at the pointer, recoils, curls around a wound and goes limp. The neck is only as strong as the flesh and spine left in it, so a damaged neck gives way, stays bent and finally parts.
- **Armor and face** ([`public/wear.js`](public/wear.js)): a soft vest (NIJ IIIA) stops handguns, buckshot and slugs, a plate vest (IV) also stops rifles until a plate has been hit too often, and the helmet stops handguns. What is stopped still dents, bruises or stuns. The eyes track, blink, dilate and glaze, and the jaw opens.
- **Sound** ([`public/sound.js`](public/sound.js)): every sound is synthesised in the browser and played through a modelled concrete room.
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
| .22 LR | 152 J | 37 cm | 4.7 cm |
| 9 mm +P hollow point | 563 J | 30 cm | 10.6 cm |
| .45 ACP hollow point | 523 J | 35 cm | 8.9 cm |
| .44 Magnum hollow point | 1,442 J | 49 cm | 12.0 cm |
| 5.56 mm | 1,730 J | 38 cm | 13.9 cm |
| 5.45 x 39 mm (AK-74) | 1,499 J | 50 cm | 13.7 cm |
| 7.62 x 39 mm (AK-47) | 1,983 J | 68 cm | 12.4 cm |
| .308 / 7.62 NATO | 3,493 J | 60 cm | 16.4 cm |
| .50 BMG | 16,634 J | over 1.5 m | 25.0 cm |
| 12 ga birdshot, 40 pellets shown | 249 J | 10 cm | 1.9 cm per pellet |
| 12 ga 00 buckshot, 9 pellets | 2,520 J | 40 cm | 4.3 cm per pellet |
| 12 ga slug | 2,962 J | 36 cm | 13.0 cm |

What these were checked against:

- **9 mm, slug and 00 buckshot:** tuned to land near published 10% gelatin results.
- **.22 LR:** turns over once and carries on base first, stopping near 36.5 cm ([Hollerman 1990](https://wrrb.ca/sites/default/files/Hollermann%201990.pdf)).
- **5.45 mm, 7.62 x 39 mm and .308:** the cavity along the whole path is fitted to [published wound profiles](https://commons.wikimedia.org/wiki/File:RussianWP.jpg). Both AK rounds open two cavities, one per turn. The Soviet 7.62 x 39 mm often leaves a torso before it tumbles. The .308 uses the 7.62 x 54R profile, which [Fackler](https://secondtry-v2.pages.dev/SpecialReports/spreport30%20Addendum.htm) says closely matches the US 7.62 NATO. The distance to the first turn varies by about 25% from shot to shot, as he reports.
- **5.56 mm:** the same article implies about 36 cm deep and 14 cm wide.
- **Armor:** what each level stops follows the [NIJ 0101.06 levels](https://nij.ojp.gov/library/publications/understanding-nij-010106-armor-protection-levels). Dent depths and repeat-hit limits are estimates.
- **.45 ACP:** published 230 grain hollow points stop at 13.75 to 14.55 inches (35 to 37 cm) in bare 10% gelatin ([American Rifleman](https://www.americanrifleman.org/articles/2013/12/23/mastery-of-metals-federal-hst-and-guard-dog-loads/), [Speer](https://le.vistaoutdoor.com/downloads/catalogs/GoldDotPoster.pdf)).
- **Birdshot:** published tests put most pellets around 4 inches (10 cm), with a range of 2 to 6 ([OutdoorHub](https://www.outdoorhub.com/?p=407074)).
- **.44 Magnum:** an estimate. Published results run from 14 to 29 inches depending on the bullet and speed.
- **.50 BMG:** an estimate that has not been checked. The one gelatin test found only says it left a 16 inch block.

A real birdshot shell holds several hundred pellets, so its energy here is only a fraction of the real load.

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
