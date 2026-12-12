# `src/world` — architecture & navigation guide

The 3D world is built from **data → logic → craft → assembly** layers. Read this file first
when you need to find where something lives; almost every landmark follows the same shape.

## Layer map

| Layer | Modules | Responsibility |
| --- | --- | --- |
| **Data** | `pashupatinathData.ts`, `boudhanathData.ts`, `pumdikotData.ts`, `portfolioCampusData.ts`, `himalayaTrekData.test.ts` | Pure numbers: coordinates, footprints, tree spots, plaza heights. No Three.js meshes. |
| **Logic** | `worldLogic.ts`, `perfLogic.ts`, `physicsBvh.ts`, `pigeonBehavior.ts` | Terrain sampling, walkable surfaces, tree/grass spot generation, LOD & culling rules, flock simulation. Pure functions, unit-tested. |
| **Craft** | `*Craft.ts`, `*Textures.ts`, `*Sculpt.ts` | Procedural geometry & texture builders for one landmark. These own detail; they never place themselves in the world. |
| **Assembly** | `*Complex.ts`, `*Temple.ts`, `*Plaza*.ts`, `*Gate*.ts` | Compose craft pieces into a landmark group at its world position. |
| **Engine** | `WorldEngine.ts`, `mountainAndTerrain.ts`, `weatherParticles.ts`, `soundEngine.ts` | Scene graph root, terrain, global instancing, atmosphere, audio. |

## Shared helper modules (use these instead of copying code)

| Module | What it provides |
| --- | --- |
| `mathCraft.ts` | `hash2` / `hash2d` (deterministic noise), `mulberry32` (seeded RNG), `seededUnit`, `clamp01`, `lerp`, `smoothstep`. |
| `canvasCraft.ts` | `makeCanvas`, `makeHeadlessSafeCanvas` (Node-safe stub for tests), `heightCanvasToNormal`, `heightCanvasToNormalSimple`, `heightToNormalCanvas`, `heightToAoCanvas`, `buildTex`. |
| `sculptureCraft.ts` | `applyCavityGradient` (baked gold/bronze cavity shading), `createAnatomicalLoftGeo` (spine-lofted animal bodies), `createContinuousLimbGeo` (capped organic tubes for limbs/horns/tails). |
| `meshOptimization.ts` | Texture/material caches (`getCachedTexture`, `getCachedMaterial`), `isInsideOccluderSubtree`, `mergeStaticMeshesByMaterial`. |
| `botanicalCraft.ts` | Leaf-spray textures, palm/shrub geometry, wind uniforms. Re-exports `mulberry32` and `makeHeadlessSafeCanvas`. |
| `pashupatinathPlanterBotany.ts` | Planter botany geometry (`createTaperedWoodyBranchGeo`, `createMultiShoot3DBoughGeo`, `createFivePetalCuppedBlossomGeo`, `createArchedFernBladeGeo`) shared with Pumdikot. |
| `pashupatinathFenceCraft.ts` | `createUvScaledBox`, shared by the NS gate and Bagmati craft modules. |

**Rule:** if a helper already exists in one of the modules above, import it. A landmark module
should only define geometry that is visually unique to that landmark.

## Trees: one global forest, not per-landmark copies

Trees are **not** authored per location. The pipeline is:

1. `worldLogic.getWorldTreeSpots()` — one deterministic pass over the whole map that returns
   every tree spot (position, species, scale, rotation) for all landmarks at once.
2. `mountainAndTerrain.createInstancedFoliage()` — groups those spots by species and builds
   **one** `InstancedMesh` per species (palms plus the cached skeleton bundles `wide`, `birch`,
   `deodar`, `cypress`), so hundreds of trees cost a handful of draw calls.

Adding a new tree species or a new grove therefore means adding data/logic, never copying a
tree builder into another landmark file. Landmark-specific sculpted trees (for example the
Janaki Chowk Chautara or the Pashupatinath Chautara) stay in their own craft module because
they are visually distinct one-offs.

## Conventions

- One landmark = one `*Complex.ts` entry point returning a `THREE.Group`.
- Textures are cached by key through `getCachedTexture`; never rebuild a texture per mesh.
- Anything that must run under `node --test` must use `makeHeadlessSafeCanvas`.
- Tests live next to the module as `*.test.ts` and run with `npx tsx --test src/world/*.test.ts`.
- `npm run lint` (tsc) and `npm run build` must stay green; the visual output must not change
  when refactoring — verify by keeping geometry parameters and counts identical.

## Scripts

- `scripts/generate-nepali-lanterns-glb.ts` — offline GLB export for lantern props.
- `scripts/inspect-world-build.ts` — headless smoke build of every landmark (no DOM needed).