# Artem Gorbachev · Unity Developer

A game development portfolio with three interactive WebGL studies adapted from Unity projects. The site serves HTML, CSS, JavaScript, and media directly from `public/`. It requires no build step.

## Local preview

From the repository root, run:

```sh
python3 -m http.server 8000 --directory public
```

Open [the local preview](http://localhost:8000) in a browser with WebGL support.

## Shader studies

- **SonarShader · Static Dread: The Submarine.** Scan a procedural seabed using the depth colors, contact density, and pulse width from `Terrain_TerrainScanner.mat` and `SonarObject.shader`. Click or tap the seabed to send a scanner pulse, or focus it and press Enter or Space. When the front reaches a vessel, its silhouette and colored corners appear for ten seconds. A new hit restarts the timer. Contact ripples continue between scans, including while both ships are hidden. Half-second RMS envelopes from the game recordings drive visual ripples. The shader sums signed displacements from both ships and the scanner, so overlapping crests reinforce and opposing phases attenuate. The resulting field slightly lifts or lowers the terrain points. Following `ModelSoundSource`, the waves travel at 10 world units per second and fade over 50 units.
- **Highlight · Survivors.** Move the pointer across the nautical chart. Inside the chart, the game's `SolarSuitHighlightCorners` sprite frames the pointer. Outside it, `SolarSuitHighlightArrow` points toward it from the chart edge. Both markers use the game's upgrade crystal highlight color.
- **The Lighthouse Eye · Static Dread: The Lighthouse.** Raise the paranormality level to blend the original lighthouse painting with its haunted variant, `Pic6`. The painted pupil follows the pointer anywhere on the page. Wave, lens, and noise settings come from `Supporter1.mat`. The frame and its aperture mask were projected from the game's `Frame.6` mesh and `PropsTex` texture.

## Deployment

Cloudflare manages automatic deployments through its repository integration. The Workers configuration in `wrangler.jsonc` points to `public/` as the static asset directory.
