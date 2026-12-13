# Live validation

2026-12-12: Cabinitron accepted a synthetic 512 x 512 RGBA PNG, 1,049,236 bytes, in nine ordered chunks (128 KiB maximum). After execution interruptions, status returned offsets 524288 and 1048576; the transfer resumed without creating a duplicate asset. Finalization passed and reported the correct dimensions. Independent Python hashlib regeneration matched the server SHA-256: `fb3f6621b37ce87476b94d0ce92f6fc21be2cd3b1457c6d4907c906cff29a3fc`.

Fixture was not published to a library. No tenant identifiers or credentials are included here. Individual opaque Base64 calls can trigger host security approvals; respect these approvals. Prefer authorized direct PUT for existing files and structured server-side generation for generated assets where available. Identical retry behavior was not independently confirmed by returned results. This test validates the live protocol, not execution of the packaged adapter itself.
