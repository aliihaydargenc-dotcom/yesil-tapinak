# Asset provenance

V11 deploys **public-v11/** only (Vite publicDir). The old **public/** directory is retained in Git for rollback but is neither served by Vite nor copied to dist. Old WEBP/MP3 provenance is unknown; they are quarantined, not relicensed.

| Asset family | Author/source | License | Changes / attribution |
|---|---|---|---|
| Six regional map illustrations | V11 contributors; tools/build-v11-art.py, using our own REGIONS geometry | CC0-1.0 | Original drawing; no downloaded imagery |
| Independent limb sprite frames, portraits, three tower tiers, enemy variants | V11 contributors; tools/build-v11-art.py | CC0-1.0 | Original drawing; limbs/accessories posed individually before baking |
| Fog, shadows, sparks, leaf | V11 contributors; tools/build-v11-art.py | CC0-1.0 | Original mathematical stamps |
| PCM music and sound samples | V11 contributors; tools/build-v11-art.py | CC0-1.0 | Offline composition and warm decaying plucks/percussion; no external samples |
| Runtime foley | Existing project src/engine/foley.ts | Project code | Original procedural noise/wood transients |
| Phaser 4.2.1 | https://github.com/phaserjs/phaser | MIT | Installed package license retained |

All generated V11 art and PCM files are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Attribution is appreciated but not required. The SHA-256 of **every** deployed source asset, source generator, modification description and author is in [ASSET_MANIFEST.json](ASSET_MANIFEST.json). Regenerate using Python/Pillow and Node: `python tools/build-v11-art.py`.

Candidate sources in the brief: https://kenney.nl/assets, https://quaternius.com/, https://opengameart.org/content/tower-defense-assets-isometric. No packages were admitted from these catalogs; no site-wide licensing assumption is made. Locally drawn art avoids mixed projection and uncertain legacy rights. No paid assets, services, providers or API dependencies were added.
