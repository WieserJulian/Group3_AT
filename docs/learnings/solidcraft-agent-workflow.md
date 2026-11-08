# SolidCraft agent workflow (learnings, 31 Oct 2026)

Traps and working patterns found while an agent (Claude Code + SolidCraft MCP, app 0.28.0) built the Choc parts.

## Session and files

- The MCP server runs **headless** if the app is not open at start. Once the headless design has features it
  **stays headless**: the user does not see the work. When the design is empty again (after `new_design`), the next
  call may bridge to the running app. Model renders with a dark background came from the app.
- `save` / `export` only write inside allowed folders: the project folder, SolidCraft's recovery folder, or a folder
  added with `--allow-path`. A temp/scratch folder is refused.
- **`new_design` as a step inside `batch`, right after opening an assembly, did not clear it**: the next part was built
  into the assembly. Call the `new_design` tool directly and check `inspect_design` shows no bodies.
- **`open` on a path that was opened earlier in the session can return the old in-memory copy**, even after the file
  was rewritten on disk (seen with an assembly rebuilt by `build_assembly_choc.py`: old transforms, new part missing).
  Call `new_design` first, then `open`, and check the feature count.
- The app writes `.~<file>.lock` next to every open design. These are ignored in `.gitignore`. Don't move or
  overwrite a design while its lock file exists.

## Assembly file format (`.solidcraft` = zip)

- `document.json` holds `components`, `occurrences`, `features`, `links`, `next_id`.
- Each part is an `import` feature with an embedded STEP (`blobs/<sha256>.step`) and a `links` entry with the
  relative path to the part design. Occurrences carry a 4x4 transform (translation in the 4th row).
- Components, occurrences and features share one id counter (`next_id`).
- So an assembly can be generated: export each part as STEP, swap the blob, edit occurrences.
  See `software/tools/build_assembly.py` (MX) and `software/tools/build_assembly_choc.py` (all Choc variants from one table).

## Modelling patterns that worked

- Parameters first, every feature driven by expressions; one `batch` per stage; `measure` after each stage and
  compare volume and bbox with a hand-computed value (agreement was within 0.01 %).
- Leg/slot size check: `measure` two opposite faces → the minimum distance is the feature size.
- Fillet and chamfer edge picks are resolved once and **follow parameter changes**. One cap design was resized
  from 17.5 to 37.05 mm wide without rework.
- Variants: `parameters.change {changes: {...}}`, then `body.rename`, then `export`. Labels use `sketch.text` with
  `text_expression` set to a text parameter, so the engraving follows the variant.
- `sketch.create {plane: XY, flip: true}` makes text read correctly from **below**, but sketch y then points to
  **world −Y** (our label landed near the +Y edge).
- `measure` on a full assembly returns about 60 KB. Save it to a file and summarise it with a script.

## Not explained yet

- `cap_fit_0.20` reports one face of type `sphere` (probably in the "2" glyph). The body is closed and its volume is
  plausible. Check the label in the slicer.
