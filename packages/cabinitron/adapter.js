// callTool must run inside an approved private execution surface. The callback
// receives a short tool name and returns an MCP result or its unwrapped data.
export function cabinitronAdapter(callTool) {
  async function call(name, args) {
    try {
      let result = await callTool(name, args);
      if (result?.error) throw new Error();
      result = result?.result ?? result;
      if (result?.isError || result?.error) throw new Error();

      // Some hosts wrap the MCP result in their own structured content.
      if (Array.isArray(result?.structuredContent?.content)) result = result.structuredContent;
      if (result?.isError) throw new Error();
      const payload = result?.structuredContent ??
        (Array.isArray(result?.content) ? result.content.find(block => block.type === "text")?.text :
          result?.text ?? result);
      const data = typeof payload === "string" ? JSON.parse(payload) : payload;
      if (!data || typeof data !== "object" || data.isError || data.error ||
          typeof data.uploadSessionId !== "string") throw new Error();
      // Create may also return an HTTPS capability. Only return transfer state.
      const {
        uploadSessionId, state, transport, expectedByteLength, expectedSha256,
        receivedByteLength, validationStatus, calculatedSha256, assetId,
      } = data;
      return {
        uploadSessionId, state, transport, expectedByteLength, expectedSha256,
        receivedByteLength, validationStatus, calculatedSha256, assetId,
      };
    } catch {
      // Connector errors can include opaque arguments, URLs or provider output.
      throw new Error(`Cabinitron ${name} failed. Resolve any host approval or tool error before resuming.`);
    }
  }
  return {
    maxBytes: 2 * 1024 * 1024,
    chunkSize: 128 * 1024,
    create: meta => call("create_asset_upload_session", meta),
    status: uploadSessionId => call("get_asset_upload_status", { uploadSessionId }),
    append: (uploadSessionId, chunkIndex, byteOffset, dataBase64, sha256) =>
      call("append_asset_upload_chunk", { uploadSessionId, chunkIndex, byteOffset, dataBase64, sha256 }),
    finalize: uploadSessionId => call("finalize_asset_upload", { uploadSessionId }),
  };
}
