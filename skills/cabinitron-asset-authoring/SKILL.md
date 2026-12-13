---
name: cabinitron-asset-authoring
description: Generate and validate original GLB models and PNG texture maps for Cabinitron, transfer them through MCP, manage reusable library entries and place approved assets in saved designs. Use for custom interior objects, cabinetry accessories, materials and game assets.
---
# Asset authoring
Inspect current libraries and material definitions before creating duplicates. Discover live upload, inspection, library and design editing schemas. Read references/portable.js and include its source in the same execution call as generation and upload. Use meshGLB or boxGLB for basic geometry in metres, Y up, bottom centred, +Z front. Use pngRGBA for basic image maps; uncompressed PNGs may exceed chunk limits. Compute SHA-256 and upload through the bundled adapter. Never emit binary payloads into context.
Validate dimensions, geometry, orientation and map semantics; inspect finalized GLB through MCP. Basic meshes are not production-quality models. Compare candidate materials against existing materials at identical scale, lighting and camera; retain existing materials unless demonstrably improved. Respect licensing. Obtain actual client previews before claiming visual approval; cached image retrieval is not rendering.
Create library entries only within authorized scope, using stable request IDs and verified asset IDs. Preview placement and apply revision guards. Do not publish fixtures or overwrite existing material revisions automatically. Report actual verified changes and blockers.
