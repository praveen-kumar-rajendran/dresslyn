#!/usr/bin/env node
// Scripted JSON-RPC session against server.mjs using a temporary data file.
// Run: node mcp/test.mjs

import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const tempDir = mkdtempSync(join(tmpdir(), "dresslyn-mcp-test-"));
const dataPath = join(tempDir, "wardrobe.json");

const server = spawn(process.execPath, [join(here, "server.mjs")], {
  cwd: tempDir,
  env: { ...process.env, DRESSLYN_DATA: dataPath },
  stdio: ["pipe", "pipe", "pipe"],
});

let stderr = "";
server.stderr.on("data", (chunk) => {
  stderr += chunk;
});

const pending = new Map();
let buffer = "";
server.stdout.on("data", (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (!line) continue;
    const message = JSON.parse(line);
    const waiter = pending.get(message.id);
    if (waiter) {
      pending.delete(message.id);
      waiter(message);
    }
  }
});

let nextId = 1;
function request(method, params) {
  const id = nextId++;
  return new Promise((resolvePromise, rejectPromise) => {
    const timer = setTimeout(
      () => rejectPromise(new Error(`Timed out waiting for ${method}. Server stderr: ${stderr}`)),
      5000,
    );
    pending.set(id, (message) => {
      clearTimeout(timer);
      resolvePromise(message);
    });
    server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
}

function notify(method, params) {
  server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method, params })}\n`);
}

async function callTool(name, args = {}) {
  const response = await request("tools/call", { name, arguments: args });
  if (response.error) throw new Error(`${name} returned RPC error: ${JSON.stringify(response.error)}`);
  const result = response.result;
  if (result.isError) throw new Error(`${name} returned tool error: ${result.content?.[0]?.text}`);
  return result.structuredContent ?? JSON.parse(result.content[0].text);
}

function assert(condition, label) {
  if (!condition) throw new Error(`Assertion failed: ${label}`);
  console.log(`PASS ${label}`);
}

try {
  // Handshake
  const init = await request("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "dresslyn-test", version: "0.1.0" },
  });
  assert(init.result.serverInfo.name === "dresslyn-mcp", "initialize returns serverInfo name");
  assert(init.result.serverInfo.version === "0.1.0", "initialize returns serverInfo version");
  assert(init.result.protocolVersion === "2024-11-05", "initialize returns protocolVersion");
  assert(Boolean(init.result.capabilities.tools), "initialize advertises tools capability");
  notify("notifications/initialized");

  const ping = await request("ping");
  assert(ping.result && Object.keys(ping.result).length === 0, "ping returns empty result");

  const unknown = await request("no/such-method");
  assert(unknown.error?.code === -32601, "unknown method returns error -32601");

  // Tool catalogue
  const listed = await request("tools/list");
  const toolNames = listed.result.tools.map((tool) => tool.name).sort();
  assert(
    JSON.stringify(toolNames) ===
      JSON.stringify(["add_item", "list_wardrobe", "log_worn", "suggest_outfit", "wardrobe_stats"]),
    "tools/list returns the five wardrobe tools",
  );

  // Seed the wardrobe through add_item calls.
  const seeds = [
    { name: "White Oxford shirt", type: "top", color: "white", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 4 },
    { name: "Blue striped shirt", type: "top", color: "blue", pattern: "striped", occasions: ["work"], seasons: ["all-season"], formality: 4 },
    { name: "Navy trousers", type: "bottom", color: "navy", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 4 },
    { name: "Grey trousers", type: "bottom", color: "grey", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 4 },
    { name: "Black derby shoes", type: "shoes", color: "black", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 4 },
    { name: "Brown loafers", type: "shoes", color: "brown", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 3 },
    { name: "Charcoal blazer", type: "layer", color: "charcoal", pattern: "solid", occasions: ["work"], seasons: ["winter", "autumn"], formality: 5 },
    { name: "Steel watch", type: "accessory", color: "grey", pattern: "solid", occasions: ["work"], seasons: ["all-season"], formality: 4 },
  ];
  const added = [];
  for (const seed of seeds) {
    const { item } = await callTool("add_item", seed);
    assert(Boolean(item.id), `add_item creates ${seed.name} with an id`);
    added.push(item);
  }

  // Listing, with and without a type filter.
  const all = await callTool("list_wardrobe");
  assert(all.count === seeds.length, "list_wardrobe returns every seeded item");
  const tops = await callTool("list_wardrobe", { type: "top" });
  assert(tops.count === 2 && tops.items.every((item) => item.type === "top"), "list_wardrobe filters by type");

  // Outfit suggestion for a cool work day should include a layer.
  const outfit = await callTool("suggest_outfit", { occasion: "work", tempC: 12 });
  const outfitTypes = outfit.picks.map((item) => item.type);
  assert(outfitTypes.includes("top"), "suggest_outfit picks a top");
  assert(outfitTypes.includes("bottom"), "suggest_outfit picks a bottom");
  assert(outfitTypes.includes("shoes"), "suggest_outfit picks shoes");
  assert(outfitTypes.includes("layer"), "suggest_outfit adds a layer at 12°C");
  assert(typeof outfit.explanation === "string" && outfit.explanation.length > 0, "suggest_outfit explains its picks");
  assert(outfit.itemIds.length === outfit.picks.length, "suggest_outfit returns itemIds for its picks");

  // Log the outfit as worn today.
  const logged = await callTool("log_worn", { itemIds: outfit.itemIds });
  assert(logged.logged.length === outfit.itemIds.length, "log_worn records every picked item");
  assert(/^\d{4}-\d{2}-\d{2}$/.test(logged.date), "log_worn defaults to an ISO date");

  // A fresh suggestion should avoid the pieces just worn where a spare exists.
  const nextOutfit = await callTool("suggest_outfit", { occasion: "work", tempC: 12 });
  const wornTop = outfit.picks.find((item) => item.type === "top");
  const nextTop = nextOutfit.picks.find((item) => item.type === "top");
  assert(nextTop.id !== wornTop.id, "suggest_outfit avoids a top worn within the last 2 days");
  const wornBottom = outfit.picks.find((item) => item.type === "bottom");
  const nextBottom = nextOutfit.picks.find((item) => item.type === "bottom");
  assert(nextBottom.id !== wornBottom.id, "suggest_outfit avoids a bottom worn within the last 2 days");

  // Stats reflect the seed and the wear log.
  const stats = await callTool("wardrobe_stats");
  assert(stats.totalItems === seeds.length, "wardrobe_stats counts all items");
  assert(stats.byType.top === 2 && stats.byType.shoes === 2, "wardrobe_stats counts by type");
  assert(stats.totalWears === outfit.itemIds.length, "wardrobe_stats counts recorded wears");
  assert(stats.outfitsLogged === 1, "wardrobe_stats counts logged outfits");
  assert(stats.mostWorn.length > 0, "wardrobe_stats reports most worn items");

  // The data file on disk matches the documented shape.
  const onDisk = JSON.parse(readFileSync(dataPath, "utf8"));
  assert(onDisk.version === 1 && Array.isArray(onDisk.items) && Array.isArray(onDisk.outfits), "data file has version/items/outfits shape");
  const wornOnDisk = onDisk.items.find((item) => item.id === wornTop.id);
  assert(wornOnDisk.wears.includes(logged.date), "data file persists wear dates");

  console.log("PASS all Dresslyn MCP tests");
} finally {
  server.stdin.end();
  server.kill();
  rmSync(tempDir, { recursive: true, force: true });
}
