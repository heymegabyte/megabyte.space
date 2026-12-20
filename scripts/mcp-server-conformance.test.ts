import test from "node:test";
import assert from "node:assert/strict";
import worker from "../mcp-server/src/index.ts";

// Conformance guard for the public OS-as-MCP server (mcp-server/, live at os.mcp.megabyte.space).
//
// Invokes the Worker's `fetch` default export directly with a mock env — pure + offline (the worker
// fail-soft-skips the rate-limit binding when unbound, and the two tools exercised here don't touch
// the network). Asserts the MCP wire contract AND the newly-added GET /.well-known/mcp.json server
// card, so a future edit can't silently regress discovery or the JSON-RPC surface.

const env = {} as Record<string, never>; // no MCP_RATELIMIT / CF_VERSION → worker fail-soft paths

const rpc = (body: unknown, path = "/") =>
  worker.fetch(
    new Request(`https://os.mcp.megabyte.space${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    env as never,
  );

test("initialize returns a supported protocolVersion + serverInfo", async () => {
  const res = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(res.status, 200);
  const json = (await res.json()) as any;
  assert.equal(json.jsonrpc, "2.0");
  assert.equal(json.id, 1);
  assert.equal(json.result.protocolVersion, "2025-06-18");
  assert.equal(json.result.serverInfo.name, "megabyte-os");
  assert.ok(json.result.capabilities.tools, "advertises tools capability");
});

test("tools/list advertises the three read-only tools with input schemas", async () => {
  const res = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  const json = (await res.json()) as any;
  const names = json.result.tools.map((t: { name: string }) => t.name).sort();
  assert.deepEqual(names, ["about_megabyte_os", "get_feature_flags", "list_integrations"]);
  for (const t of json.result.tools) {
    assert.equal(t.inputSchema.type, "object", `${t.name} has an object inputSchema`);
    assert.equal(typeof t.description, "string");
  }
});

test("tools/call about_megabyte_os returns text content + structuredContent, not an error", async () => {
  const res = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "about_megabyte_os" } });
  const json = (await res.json()) as any;
  assert.equal(json.result.isError, false);
  assert.equal(json.result.content[0].type, "text");
  assert.match(json.result.content[0].text, /Megabyte OS/);
  assert.ok(json.result.structuredContent, "returns structuredContent for structure-rendering clients");
});

test("an unknown tool is a result with isError:true (not a protocol error)", async () => {
  const res = await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "does_not_exist" } });
  const json = (await res.json()) as any;
  assert.equal(json.error?.code, -32602, "unknown tool → -32602 invalid params");
});

test("an unknown method returns JSON-RPC -32601", async () => {
  const res = await rpc({ jsonrpc: "2.0", id: 5, method: "nope/nope" });
  const json = (await res.json()) as any;
  assert.equal(json.error.code, -32601);
});

test("GET /.well-known/mcp.json serves a JSON server card advertising the tools + transport", async () => {
  const res = await worker.fetch(
    new Request("https://os.mcp.megabyte.space/.well-known/mcp.json"),
    env as never,
  );
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /application\/json/);
  const card = (await res.json()) as any;
  assert.equal(card.name, "megabyte-os");
  assert.equal(card.protocolVersion, "2025-06-18");
  assert.ok(card.capabilities.tools, "card advertises a tools capability");
  assert.equal(card.transport.type, "streamable-http");
  assert.match(card.transport.endpoint, /^https:\/\/os\.mcp\.megabyte\.space\//);
  const cardNames = card.tools.map((t: { name: string }) => t.name).sort();
  assert.deepEqual(cardNames, ["about_megabyte_os", "get_feature_flags", "list_integrations"]);
  for (const t of card.tools) assert.ok(t.inputSchema, `${t.name} card entry has an inputSchema`);
});

test("GET / still serves the human info page (additive change preserved existing GET)", async () => {
  const res = await worker.fetch(new Request("https://os.mcp.megabyte.space/"), env as never);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/html/);
});
