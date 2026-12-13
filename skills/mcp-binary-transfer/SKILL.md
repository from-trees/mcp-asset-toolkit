---
name: mcp-binary-transfer
description: Transfer generated binary assets through authenticated MCP tools without exposing base64 payloads to model context. Use for GLB, PNG, texture, or other binary uploads, resumable chunk transfers, checksum verification and connector upload troubleshooting.
---
# Binary transfer
Discover live connector schemas and permissions. Read references/portable.js, generated from the canonical toolkit at packaging time. Include its source in the same execution call as the binary generator and upload invocation; do not assume imports or shared runtime state.
Generate bytes inside the execution runtime. Compute sha256(bytes), then call upload(bytes, {requestId,kind,filename,contentType,sha256:sha256(bytes)}, cabinitronAdapter(tools)) for Cabinitron. Use stable request IDs for identical retries. Verify current chunk and size limits first. On interruption recover session status and retry with identical bytes and metadata. Report only asset ID, length, digest and validation status.
For existing files prefer supported attachment references or authorized direct upload. Do not claim a filesystem bridge exists. Never print binary payloads, signed URLs or credentials. Do not publish test assets. For other connectors implement the adapter contract in upload.js.
