# V11.2 landscape preview
- Based on V11.1 commit 7d289bfd; independent preview branch. Main and V11.1 branch unchanged.
- Landscape projection maps old world (x,y) to (y,1-x); input performs exact inverse. Original path/pad IDs, save schema and progression remain unchanged. Portrait fallback remains available.
- Landscape control deck on the right; separate top HUD/status and bottom guidance lane.
- Terrain is composed from upright Flare tiles around transformed paths, not a rotated or stretched portrait bitmap. Cropped atlas: source https://github.com/flareteam/flare-game/tree/c641d2ac2801617f6be3e327454de39250d489b9/mods/fantasycore ; source tileset_grassland.png and tileset_grassland.txt. CC BY-SA 3.0, Flare credits retained in public-v11/licenses. Atlas adapted at 32% resolution. First map is the reference; other regions reuse this tileset with region grading and their own paths, not finished unique art.
- Actor display sizes use the short map axis rather than total landscape width. Physics and hit distances retain the original world coordinate space, but the aspect-dependent range metric can change with viewport; campaign balance needs testing.
- Updated existing browser click helper and four-viewport UI scenario for landscape. New runtime browser tests, visual reference replacement and physical device performance are not verified by build alone.
