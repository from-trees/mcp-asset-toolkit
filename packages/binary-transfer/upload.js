import { base64 } from "./base64.js";
import { sha256 } from "./sha256.js";

function checkState(status) {
  if (status.state === "expired") {
    throw new Error("Upload session expired. Confirm a new attempt and use a new requestId.");
  }
  if (status.state === "failed" || status.state === "aborted") {
    throw new Error(`Upload session is ${status.state}.`);
  }
}

export async function upload(bytes, meta, adapter, { wait } = {}) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > adapter.maxBytes) {
    throw new Error("Invalid binary size");
  }
  if (!Number.isSafeInteger(adapter.chunkSize) || adapter.chunkSize < 1) {
    throw new Error("Invalid chunk size");
  }
  if (meta.sha256 !== sha256(bytes)) throw new Error("Local SHA-256 mismatch");

  const session = await adapter.create({ ...meta, byteLength: bytes.length });
  const id = session.uploadSessionId;
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error("Invalid upload session ID");
  }
  let status = await adapter.status(id);
  checkState(status);
  const offset = status.receivedByteLength;
  if (status.expectedByteLength !== bytes.length || status.expectedSha256 !== meta.sha256) {
    throw new Error("Upload session metadata mismatch");
  }
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > bytes.length ||
      (offset !== bytes.length && offset % adapter.chunkSize !== 0)) {
    throw new Error("Invalid resume offset");
  }
  if (status.transport === "direct" && offset !== bytes.length) {
    throw new Error("This session requires a direct upload");
  }

  if (status.state === "pending" || status.state === "uploading") {
    for (let start = offset; start < bytes.length; start += adapter.chunkSize) {
      const chunk = bytes.subarray(start, start + adapter.chunkSize);
      status = await adapter.append(id, start / adapter.chunkSize, start, base64(chunk), sha256(chunk));
      checkState(status);
      if (status.receivedByteLength !== start + chunk.length) {
        throw new Error("Unexpected received length. Check status before resuming.");
      }
    }
  }
  if (status.state === "uploaded") status = await adapter.finalize(id);
  if (wait) {
    for (let attempt = 0; status.state === "validating" && attempt < 5; attempt++) {
      await wait(500 * (attempt + 1));
      status = await adapter.status(id);
    }
  }
  checkState(status);
  if (status.state === "validating" || status.state === "uploaded") {
    throw new Error(`Validation pending for session ${id}. Resume with the same requestId and bytes.`);
  }
  if (status.state !== "finalized" || status.validationStatus !== "passed" ||
      !status.assetId || status.receivedByteLength !== bytes.length ||
      status.calculatedSha256 !== meta.sha256) {
    throw new Error("Integrity verification failed");
  }
  return { assetId: status.assetId, sha256: status.calculatedSha256, byteLength: bytes.length };
}
