# MCP Asset Toolkit

Portable JavaScript for token-efficient binary generation and transfer through MCP. Cabinitron is the first adapter.

Keep binary buffers inside the execution runtime. Never print base64 payloads or credentials. The toolkit must work without Node-specific APIs in its portable core.

Run `npm test` for offline tests. Live integration tests must use explicitly authorized staging assets, never publish fixtures, and verify checksums. Skills are distributed from versioned source; plugin bundling support must be verified separately.

Run `npm run package:skills` to build clean, reproducible archives with Info-ZIP.
Each skill has its own `SKILL.md`, interface metadata and a runtime-ready
`references/portable.js` bundled from the canonical modules. Version tags
publish both archives and `SHA256SUMS`.
