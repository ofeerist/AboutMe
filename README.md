# Artem Gorbachev · Unity Developer

A Unity game development portfolio in English, Russian and Kazakh. The Cloudflare Worker renders one portfolio homepage. Signing in adds a portrait to the profile and appends private work to the shader, experience and engineering lists. WebGL exhibits and their controls follow the page language.

[Open the portfolio in English](https://aboutme.podvallove.org/?lang=en) · [Watch the 23-second portfolio demo](docs/media/portfolio-demo.mp4) · [Assignment checkpoints and test instructions](docs/checkpoints.md)

## Local preview

Use Node.js 22.12+ and Wrangler 4.169 or later. From this checkout, run:

```sh
npx wrangler dev
```

Open the local URL printed by Wrangler. Select a language in the header or use `/?lang=en`, `/?lang=ru` or `/?lang=kk`. Use the sign-in link in the header to return to the homepage with the private projects available. The local account details are in `.portfolio-login.txt`.

## Shader studies

- **SonarShader · Static Dread: The Submarine.** Scan a procedural seabed using the depth colors, contact density, and pulse width from `Terrain_TerrainScanner.mat` and `SonarObject.shader`. Click or tap the seabed to send a scanner pulse, or focus it and press Enter or Space. When the front reaches a vessel, its silhouette and colored corners appear for ten seconds, fading together over the final 2.8 seconds. Separate controls adjust the height response and each vessel’s visual signal level. A new hit restarts the timer. Contact ripples continue between scans, including while both ships are hidden. Half-second RMS envelopes from the game recordings drive visual ripples. The shader sums signed displacements from both ships and the scanner, so overlapping crests reinforce and opposing phases attenuate. The resulting field slightly lifts or lowers the terrain points. Following `ModelSoundSource`, the waves travel at 10 world units per second and fade over 50 units.
- **The Lighthouse Eye · Static Dread: The Lighthouse.** Raise the paranormality level to blend the original lighthouse painting with its haunted variant, `Pic6`. The painted pupil follows the pointer anywhere on the page. Wave, lens, and noise settings come from `Supporter1.mat`. The frame and its aperture mask were projected from the game's `Frame.6` mesh and `PropsTex` texture.

## Private materials

The account password unlocks the AES-GCM bundle using a key derived with PBKDF2. A successful login starts a four-hour server-side session. A Cloudflare Durable Object holds the key until expiry or sign-out. The browser receives only a secure, HTTP-only session identifier. The Worker checks this session before adding private material to the homepage or returning its assets. The editable originals live in the ignored `private/` directory. The deployed Worker contains their AES-GCM encrypted bundle, `server/vault.json`. To rebuild the bundle after editing a text, image or demo, run:

```sh
node scripts/private.mjs pack
```

On a fresh checkout, restore the matching `.portfolio-login.txt` from your secure backup, then run `node scripts/private.mjs unpack` into an empty `private/` directory. Keep the generated high-entropy password in your password manager. The `init` command generates credentials for a new portfolio. Repacking starts a new bundle edition and expires sessions for the previous one.

## Deployment

Pushing to the connected production branch triggers the existing Cloudflare Workers build. The repository includes the encrypted bundle and `wrangler.jsonc` declares its session storage. Cloudflare provisions the SQLite-backed Durable Object on the first deployment. The build can run from a clean checkout using its usual deploy command. The account password stays in the ignored local file.

To check the deployment bundle locally, run `npx wrangler deploy --dry-run`.
