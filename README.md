# Artem Gorbachev · Unity Developer

A game development portfolio with six interactive graphics studies adapted from Unity projects. The site serves HTML, CSS, JavaScript, and media directly from `public/`. It requires no build step.

## Local preview

From the repository root, run:

```sh
python3 -m http.server 8000 --directory public
```

Open [the local preview](http://localhost:8000) in a browser with WebGL support.

## Shader studies

- **SonarShader · Static Dread: The Submarine.** Scan a procedural seabed using the depth colors, contact density, and pulse width from `Terrain_TerrainScanner.mat` and `SonarObject.shader`. Click or tap the seabed to send a scanner pulse, or focus it and press Enter or Space. When the front reaches a vessel, its silhouette and colored corners appear for ten seconds, fading together over the final 2.8 seconds. Separate controls adjust the height response and each vessel’s visual signal level. A new hit restarts the timer. Contact ripples continue between scans, including while both ships are hidden. Half-second RMS envelopes from the game recordings drive visual ripples. The shader sums signed displacements from both ships and the scanner, so overlapping crests reinforce and opposing phases attenuate. The resulting field slightly lifts or lowers the terrain points. Following `ModelSoundSource`, the waves travel at 10 world units per second and fade over 50 units.
- **Highlight · Survivors.** Drag a vertex to reshape the cube, drag a face to rotate it on two axes, or adjust its scale. The cube bounds and the cursor marker update together. Inside the chart, the game's `SolarSuitHighlightCorners` sprite frames the pointer. Outside it, `SolarSuitHighlightArrow` points toward it from the chart edge. Both markers use the game's upgrade crystal highlight color.
- **The Lighthouse Eye · Static Dread: The Lighthouse.** Raise the paranormality level to blend the original lighthouse painting with its haunted variant, `Pic6`. The painted pupil follows the pointer anywhere on the page. Wave, lens, and noise settings come from `Supporter1.mat`. The frame and its aperture mask were projected from the game's `Frame.6` mesh and `PropsTex` texture.

- **Selection Outline · Static Dread: The Lighthouse.** A two-pass browser adaptation of the selection custom pass. The game’s Lamp and FishingRod inventory sprites supply the selected silhouette and foreground occluder. A cached mask feeds a 16-tap outline.
- **Electrical Arc · Static Dread: The Submarine.** The textured electrode head is an orthographic bake of the coil, bases, and prongs from Drone_ShockTest 2.fbx using DroneArmsTex.png. The arc ports the Lightning graph’s scrolling gradient noise, transverse profile, core exponent, and HDR color to WebGL.
- **Welding · Static Dread: The Submarine.** Drag along the branching crack on a panel sampled from DieselRoom_Dam_BaseColor.png. The fissure seed follows the WeldDecal prefab dimensions and branch settings. The decal uses the material’s white crack color, dark metal, and cubic red heat emission, tone-mapped for the browser. Two alternating WebGL textures track damage, deposited material, and heat, adapting the UpdateWeld and CoolDown compute kernels. Reset clears the weld.

## Engineering work

The portfolio includes three Survivors contributions verified against the project's Git history: spatial query grid reuse (8401abc4c), exact-size replication buffers (532f33809), and Burst preparation of water heights, instance transforms and status icons (b617e82ff).

## Deployment

Cloudflare manages automatic deployments through its repository integration. The Workers configuration in `wrangler.jsonc` points to `public/` as the static asset directory.
