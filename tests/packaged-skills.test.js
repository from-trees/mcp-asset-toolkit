import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const digest = bytes => createHash("sha256").update(bytes).digest("hex");
function build() {
  execFileSync(process.execPath, ["scripts/package-skills.mjs"]);
}
const names = ["mcp-binary-transfer", "cabinitron-asset-authoring"];
function read(name, path) {
  return execFileSync("unzip", ["-p", `dist/${name}/skill.zip`, `${name}/${path}`], { encoding: "utf8" });
}
function load(name) {
  const source = read(name, "references/portable.js");
  const exports = name === names[1] ? "boxGLB, pngRGBA, upload, sha256, cabinitronAdapter" :
    "upload, sha256, cabinitronAdapter";
  return runInNewContext(`${source}\n({ ${exports} })`, {});
}

test("both skill archives have deterministic, clean resources and portable code", () => {
  build();
  const paths = ["SKILL.md", "agents/openai.yaml", "references/portable.js"];
  const hashes = names.map(name => {
    const root = `dist/${name}`;
    const entries = execFileSync("unzip", ["-Z1", `${root}/skill.zip`], { encoding: "utf8" }).trim().split("\n");
    assert.deepEqual(entries, paths.map(path => `${name}/${path}`));
    assert.match(read(name, "SKILL.md"), new RegExp(`^---\\nname: ${name}\\ndescription: [^\\n]+\\n---`));
    assert.match(read(name, "agents/openai.yaml"), /^interface:\n  display_name: .+\n  short_description: .+/);
    load(name);
    mkdirSync(`${root}/${name}/obsolete`);
    writeFileSync(`${root}/${name}/obsolete/old.js`, "stale");
    return digest(readFileSync(`${root}/skill.zip`));
  });
  build();
  names.forEach((name, index) => {
    assert.equal(digest(readFileSync(`dist/${name}/skill.zip`)), hashes[index]);
  });
});

function harness() {
  let session;
  const chunks = [];
  let interrupt = true;
  let poll = false;
  const reply = data => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
  async function call(name, args) {
    if (name === "create_asset_upload_session") {
      session ??= {
        uploadSessionId: "fixture", expectedByteLength: args.byteLength, expectedSha256: args.sha256,
        state: "pending", receivedByteLength: 0,
      };
      return reply({ ...session, uploadUrl: "PRIVATE", requiredHeaders: { Authorization: "SECRET" } });
    }
    assert.equal(args.uploadSessionId, session.uploadSessionId);
    if (name === "append_asset_upload_chunk") {
      const bytes = Buffer.from(args.dataBase64, "base64");
      assert.equal(args.sha256, digest(bytes));
      assert.equal(args.byteOffset, args.chunkIndex * 131072);
      if (chunks[args.chunkIndex]) {
        assert.deepEqual(bytes, chunks[args.chunkIndex]);
        return reply(session);
      }
      assert.equal(args.byteOffset, session.receivedByteLength);
      chunks.push(bytes);
      session.receivedByteLength += bytes.length;
      session.state = session.receivedByteLength === session.expectedByteLength ? "uploaded" : "uploading";
      if (chunks.length === 4 && interrupt) {
        interrupt = false;
        throw new Error("PRIVATE");
      }
    }
    if (name === "finalize_asset_upload") session.state = "validating";
    if (name === "get_asset_upload_status" && session.state === "validating" && poll) {
      session.state = "finalized";
      session.calculatedSha256 = digest(Buffer.concat(chunks));
      session.validationStatus = "passed";
      session.assetId = "fixture-asset";
    }
    return reply(session);
  }
  return { call, chunks, state: () => session, finish: () => { poll = true; } };
}

test("execute the packaged authoring bundle with a >1 MiB PNG, lost acknowledgement and asynchronous validation", async () => {
  const { pngRGBA, upload, sha256, cabinitronAdapter } = load(names[1]);
  const pixels = Buffer.alloc(512 * 512 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = (i / 4) % 256;
    pixels[i + 1] = Math.floor(i / 2048) % 256;
    pixels[i + 2] = 90;
    pixels[i + 3] = 255;
  }
  const bytes = pngRGBA(512, 512, pixels);
  assert.equal(bytes.length, 1_049_236);
  assert.equal(sha256(bytes), digest(bytes));
  const server = harness();
  const adapter = cabinitronAdapter(server.call);
  const meta = { requestId: "texture", kind: "texture-map", filename: "fixture.png",
    contentType: "image/png", sha256: digest(bytes) };
  const create = await adapter.create({ ...meta, byteLength: bytes.length });
  assert.equal(create.uploadUrl, undefined);
  assert.equal(create.requiredHeaders, undefined);
  await assert.rejects(upload(bytes, meta, adapter), { message: /^Cabinitron append_asset_upload_chunk failed\./ });
  assert.equal(server.state().receivedByteLength, 524288);
  const last = server.chunks.at(-1);
  await adapter.append("fixture", 3, 393216, last.toString("base64"), digest(last));
  assert.equal(server.state().receivedByteLength, 524288);
  const result = await upload(bytes, meta, adapter, { wait: async () => server.finish() });
  assert.equal(result.assetId, "fixture-asset");
  assert.equal(result.sha256, digest(bytes));
  assert.equal(server.chunks.length, 9);
  assert.deepEqual(Buffer.concat(server.chunks), Buffer.from(bytes));
  assert.equal((await upload(bytes, meta, adapter)).assetId, result.assetId);
  server.state().calculatedSha256 = "bad";
  await assert.rejects(upload(bytes, meta, adapter), /Integrity verification failed/);
});

test("execute packaged GLB generation, handle pending validation, expiry and MCP errors", async () => {
  const { boxGLB, upload, cabinitronAdapter } = load(names[1]);
  const bytes = boxGLB(0.2, 0.1, 0.15);
  const meta = { requestId: "glb", sha256: digest(bytes) };
  const server = harness();
  const adapter = cabinitronAdapter(server.call);
  await assert.rejects(upload(bytes, { ...meta, sha256: "wrong" }, adapter), /Local SHA-256 mismatch/);
  await assert.rejects(upload(bytes, meta, adapter), /Validation pending/);
  server.finish();
  assert.equal((await upload(bytes, meta, adapter)).sha256, digest(bytes));
  server.state().state = "expired";
  await assert.rejects(upload(bytes, meta, adapter), /expired.*new requestId/);
  const failures = [
    { jsonrpc: "2.0", error: { message: "SECRET" } },
    { result: { isError: true, content: [{ type: "text", text: "SECRET" }] } },
    { structuredContent: { isError: true, content: [{ type: "text", text: "SECRET" }] } },
    { text: "unexpected non-JSON SECRET" },
  ];
  for (const result of failures) {
    await assert.rejects(cabinitronAdapter(async () => result).status("fixture"), {
      message: /^Cabinitron get_asset_upload_status failed\./,
    });
  }
});
