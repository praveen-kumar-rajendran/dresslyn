#!/usr/bin/env node
// Dresslyn local MCP server.
// Zero dependencies. Node >= 18. Speaks newline-delimited JSON-RPC 2.0
// over stdio, following the Model Context Protocol tool conventions.
// All data stays in a local JSON file; this process makes no network calls.

import { createInterface } from "node:readline";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";

const SERVER_NAME = "dresslyn-mcp";
const SERVER_VERSION = "0.1.0";
const DEFAULT_PROTOCOL_VERSION = "2024-11-05";

const TYPES = ["top", "bottom", "shoes", "layer", "accessory", "dress", "other"];

const DATA_PATH = process.env.DRESSLYN_DATA
  ? resolve(process.env.DRESSLYN_DATA)
  : resolve(process.cwd(), "wardrobe.json");

// ---------------------------------------------------------------------------
// Data store
// ---------------------------------------------------------------------------

function emptyStore() {
  return { version: 1, items: [], outfits: [] };
}

function loadStore() {
  if (!existsSync(DATA_PATH)) {
    const store = emptyStore();
    saveStore(store);
    return store;
  }
  const raw = readFileSync(DATA_PATH, "utf8").trim();
  if (!raw) {
    const store = emptyStore();
    saveStore(store);
    return store;
  }
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
    throw new Error(`Data file ${DATA_PATH} does not match the expected format.`);
  }
  return {
    version: 1,
    items: parsed.items,
    outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
  };
}

function saveStore(store) {
  mkdirSync(dirname(DATA_PATH), { recursive: true });
  const tmpPath = `${DATA_PATH}.tmp-${process.pid}`;
  writeFileSync(tmpPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  renameSync(tmpPath, DATA_PATH);
}

let store;
try {
  store = loadStore();
} catch (error) {
  process.stderr.write(`dresslyn-mcp: cannot load data file: ${error.message}\n`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

class ToolError extends Error {}

function asStringArray(value, field) {
  if (value === undefined || value === null) return [];
  if (typeof value === "string") {
    return value
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value.map((part) => String(part).trim().toLowerCase()).filter(Boolean);
  }
  throw new ToolError(`"${field}" must be an array of strings.`);
}

const FORMALITY_WORDS = {
  casual: 2,
  "smart-casual": 3,
  "smart casual": 3,
  smart: 4,
  formal: 5,
  athletic: 1,
  sport: 1,
};

function normaliseFormality(value) {
  if (value === undefined || value === null) return 3;
  if (typeof value === "string") {
    const mapped = FORMALITY_WORDS[value.trim().toLowerCase()];
    if (mapped !== undefined) return mapped;
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) value = numeric;
    else throw new ToolError('"formality" must be a number from 1 to 5.');
  }
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new ToolError('"formality" must be a number from 1 to 5.');
  }
  return Math.min(5, Math.max(1, Math.round(value)));
}

function requireString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new ToolError(`"${field}" is required and must be a non-empty string.`);
  }
  return value.trim();
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function normaliseDate(value) {
  if (value === undefined || value === null || value === "") return todayIso();
  const text = String(value).trim();
  const datePart = text.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart) || Number.isNaN(Date.parse(datePart))) {
    throw new ToolError('"date" must be an ISO date such as 2026-12-28.');
  }
  return datePart;
}

function daysSince(dateText, now = new Date()) {
  const then = Date.parse(`${String(dateText).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(then)) return Infinity;
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((today - then) / 86_400_000);
}

function lastWornDaysAgo(item) {
  if (!Array.isArray(item.wears) || item.wears.length === 0) return Infinity;
  return Math.min(...item.wears.map((date) => daysSince(date)));
}

// ---------------------------------------------------------------------------
// Outfit suggestion rules
// ---------------------------------------------------------------------------

const NEUTRAL_COLOURS = new Set([
  "black", "white", "grey", "gray", "charcoal", "navy", "beige", "cream",
  "brown", "tan", "khaki", "olive", "denim", "blue", "off-white", "ivory",
]);

const CLASHING_PAIRS = [
  ["red", "green"],
  ["red", "pink"],
  ["orange", "pink"],
  ["orange", "red"],
  ["purple", "brown"],
  ["yellow", "pink"],
];

function colourScore(candidateColour, pickedColours) {
  const colour = String(candidateColour || "").trim().toLowerCase();
  if (!colour || pickedColours.length === 0) return { score: 0, note: null };
  if (NEUTRAL_COLOURS.has(colour)) {
    return { score: 5, note: `${colour} is a neutral that pairs with the rest` };
  }
  let score = 0;
  let note = null;
  for (const picked of pickedColours) {
    if (!picked) continue;
    if (picked === colour) {
      score += 3;
      note = `matching ${colour} tones keep the outfit coordinated`;
    } else if (NEUTRAL_COLOURS.has(picked)) {
      score += 4;
      note = `${colour} sits well against the neutral ${picked}`;
    } else if (
      CLASHING_PAIRS.some(
        ([a, b]) => (a === colour && b === picked) || (b === colour && a === picked),
      )
    ) {
      score -= 8;
    } else {
      score += 1;
    }
  }
  return { score, note };
}

function targetFormality(occasion) {
  const text = occasion.toLowerCase();
  if (/(formal|wedding|interview|gala|ceremony)/.test(text)) return 5;
  if (/(work|office|meeting|business)/.test(text)) return 4;
  if (/(party|date|dinner|evening)/.test(text)) return 3.5;
  if (/(gym|sport|run|workout)/.test(text)) return 1;
  return 2.5;
}

function seasonScore(item, tempC) {
  const seasons = (item.seasons || []).map((season) => String(season).toLowerCase());
  if (tempC === undefined || seasons.length === 0) return { score: 0, note: null };
  const has = (...names) => names.some((name) => seasons.includes(name));
  if (tempC <= 12) {
    if (has("winter", "autumn", "fall", "cold")) {
      return { score: 5, note: `suited to ${tempC}°C weather` };
    }
    if (has("summer", "hot")) return { score: -6, note: null };
  } else if (tempC >= 28) {
    if (has("summer", "hot", "spring")) {
      return { score: 5, note: `light enough for ${tempC}°C weather` };
    }
    if (has("winter", "cold")) return { score: -6, note: null };
  } else if (has("spring", "autumn", "fall", "all-season", "all season")) {
    return { score: 3, note: `right for mild ${tempC}°C weather` };
  }
  return { score: 0, note: null };
}

function scoreItem(item, { occasion, tempC, pickedColours }) {
  const notes = [];
  let score = 0;

  const occasions = (item.occasions || []).map((entry) => String(entry).toLowerCase());
  if (occasions.includes(occasion.toLowerCase())) {
    score += 10;
    notes.push(`tagged for ${occasion}`);
  } else if (occasions.length === 0) {
    score += 2;
    notes.push("versatile piece with no occasion tag");
  } else {
    score -= 4;
  }

  const formalityGap = Math.abs((item.formality ?? 3) - targetFormality(occasion));
  score += Math.max(0, 6 - formalityGap * 2);
  if (formalityGap <= 0.5) notes.push("formality matches the occasion");

  const season = seasonScore(item, tempC);
  score += season.score;
  if (season.note) notes.push(season.note);

  const colour = colourScore(item.color, pickedColours);
  score += colour.score;
  if (colour.note) notes.push(colour.note);

  if (item.favourite) {
    score += 2;
    notes.push("one of your favourites");
  }

  const wornDaysAgo = lastWornDaysAgo(item);
  if (wornDaysAgo === Infinity) {
    score += 2;
    notes.push("not worn yet");
  } else if (wornDaysAgo > 7) {
    score += 1;
    notes.push(`not worn for ${wornDaysAgo} days`);
  }

  // Gentle rotation pressure: prefer pieces worn less often overall.
  score -= Math.min(3, (item.wears || []).length * 0.25);

  return { item, score, notes };
}

function pickForSlot(type, context, { required = true } = {}) {
  const all = store.items.filter((item) => item.type === type);
  if (all.length === 0) return { pick: null, relaxedRecentWear: false };

  // Prefer pieces not worn in the last 2 days; relax only when a required
  // slot would otherwise stay empty.
  const fresh = all.filter((item) => lastWornDaysAgo(item) > 2);
  const pool = fresh.length > 0 ? fresh : required ? all : [];
  if (pool.length === 0) return { pick: null, relaxedRecentWear: false };

  const ranked = pool
    .map((item) => scoreItem(item, context))
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.item.wears || []).length - (b.item.wears || []).length ||
        a.item.name.localeCompare(b.item.name),
    );
  return { pick: ranked[0], relaxedRecentWear: fresh.length === 0 };
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

const TOOLS = [
  {
    name: "list_wardrobe",
    description:
      "List wardrobe items, optionally filtered by type (top, bottom, shoes, layer, accessory, dress, other).",
    inputSchema: {
      type: "object",
      properties: {
        type: { type: "string", enum: TYPES, description: "Only return items of this type." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "add_item",
    description: "Add one clothing item to the wardrobe.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Item name, e.g. 'White Oxford shirt'." },
        type: { type: "string", enum: TYPES },
        color: { type: "string", description: "Main colour, e.g. 'navy'." },
        pattern: { type: "string", description: "Pattern, e.g. 'solid', 'striped', 'checked'." },
        occasions: {
          type: "array",
          items: { type: "string" },
          description: "Occasions this suits, e.g. ['work', 'dinner'].",
        },
        seasons: {
          type: "array",
          items: { type: "string" },
          description: "Seasons this suits, e.g. ['winter', 'autumn'].",
        },
        formality: {
          type: "number",
          minimum: 1,
          maximum: 5,
          description: "1 = very casual or athletic, 5 = formal.",
        },
      },
      required: ["name", "type"],
      additionalProperties: false,
    },
  },
  {
    name: "suggest_outfit",
    description:
      "Suggest an outfit for an occasion using colour, formality, season and recent-wear rules. Items worn in the last 2 days are avoided when a spare piece exists.",
    inputSchema: {
      type: "object",
      properties: {
        occasion: { type: "string", description: "Occasion, e.g. 'work', 'party', 'casual'." },
        tempC: { type: "number", description: "Expected temperature in Celsius, if known." },
      },
      required: ["occasion"],
      additionalProperties: false,
    },
  },
  {
    name: "log_worn",
    description: "Record that the given items were worn on a date (today by default).",
    inputSchema: {
      type: "object",
      properties: {
        itemIds: {
          type: "array",
          items: { type: "string" },
          description: "Ids of the worn items, as returned by list_wardrobe or suggest_outfit.",
        },
        date: { type: "string", description: "ISO date, e.g. 2026-12-28. Defaults to today." },
      },
      required: ["itemIds"],
      additionalProperties: false,
    },
  },
  {
    name: "wardrobe_stats",
    description: "Summarise the wardrobe: counts by type, colour and occasion, wear totals, most and least worn items.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function toolListWardrobe(args) {
  let items = store.items;
  if (args.type !== undefined) {
    if (!TYPES.includes(args.type)) {
      throw new ToolError(`"type" must be one of: ${TYPES.join(", ")}.`);
    }
    items = items.filter((item) => item.type === args.type);
  }
  return { count: items.length, items };
}

function toolAddItem(args) {
  const name = requireString(args.name, "name");
  if (!TYPES.includes(args.type)) {
    throw new ToolError(`"type" must be one of: ${TYPES.join(", ")}.`);
  }
  const item = {
    id: randomUUID(),
    name,
    type: args.type,
    color: typeof args.color === "string" ? args.color.trim().toLowerCase() : "",
    pattern: typeof args.pattern === "string" && args.pattern.trim()
      ? args.pattern.trim().toLowerCase()
      : "solid",
    occasions: asStringArray(args.occasions, "occasions"),
    seasons: asStringArray(args.seasons, "seasons"),
    formality: normaliseFormality(args.formality),
    favourite: false,
    wears: [],
  };
  store.items.push(item);
  saveStore(store);
  return { item };
}

function toolSuggestOutfit(args) {
  const occasion =
    typeof args.occasion === "string" && args.occasion.trim()
      ? args.occasion.trim()
      : "everyday";
  const tempC =
    typeof args.tempC === "number" && !Number.isNaN(args.tempC) ? args.tempC : undefined;

  const picks = [];
  const reasons = [];
  const missing = [];
  let relaxedRecentWear = false;

  const take = (slot, required = true) => {
    const context = {
      occasion,
      tempC,
      pickedColours: picks.map((item) => String(item.color || "").toLowerCase()),
    };
    const { pick, relaxedRecentWear: relaxed } = pickForSlot(slot, context, { required });
    relaxedRecentWear = relaxedRecentWear || relaxed;
    if (!pick) {
      if (required) missing.push(slot);
      return null;
    }
    picks.push(pick.item);
    reasons.push({
      itemId: pick.item.id,
      name: pick.item.name,
      type: pick.item.type,
      why: pick.notes.length > 0 ? pick.notes.join("; ") : "best available match",
    });
    return pick;
  };

  // Decide between a dress and a top + bottom pairing.
  const hasType = (type) => store.items.some((item) => item.type === type);
  const dressFitsOccasion = !/(gym|sport|run|workout)/i.test(occasion);
  let useDress = false;
  if (hasType("dress") && dressFitsOccasion) {
    if (!hasType("top") || !hasType("bottom")) {
      useDress = true;
    } else if (/(party|date|dinner|evening|formal|wedding)/i.test(occasion)) {
      const context = { occasion, tempC, pickedColours: [] };
      const bestDress = pickForSlot("dress", context).pick;
      const bestTop = pickForSlot("top", context).pick;
      useDress = Boolean(bestDress && bestTop && bestDress.score > bestTop.score + 4);
    }
  }

  if (useDress) {
    take("dress");
  } else {
    take("top");
    take("bottom");
  }
  take("shoes");

  // A layer earns its place in cool weather; without a temperature, add one
  // only for dressier occasions.
  const wantsLayer =
    tempC !== undefined ? tempC < 18 : /(formal|wedding|work|office|evening)/i.test(occasion);
  if (wantsLayer) take("layer", false);

  take("accessory", false);

  const explanationParts = [];
  if (picks.length > 0) {
    explanationParts.push(
      `For ${occasion}${tempC !== undefined ? ` at ${tempC}°C` : ""}: ` +
        reasons.map((reason) => `${reason.name} (${reason.why})`).join(", ") +
        ".",
    );
  } else {
    explanationParts.push(`No items are available yet for ${occasion}. Add some pieces first.`);
  }
  if (relaxedRecentWear) {
    explanationParts.push(
      "Note: some picks were worn within the last 2 days because no fresher spare exists for that slot.",
    );
  } else if (picks.length > 0) {
    explanationParts.push("Nothing here was worn in the last 2 days.");
  }
  if (missing.length > 0) {
    explanationParts.push(`Missing from the wardrobe: ${missing.join(", ")}.`);
  }

  return {
    occasion,
    tempC: tempC ?? null,
    picks,
    itemIds: picks.map((item) => item.id),
    missing,
    reasons,
    explanation: explanationParts.join(" "),
  };
}

function toolLogWorn(args) {
  if (!Array.isArray(args.itemIds) || args.itemIds.length === 0) {
    throw new ToolError('"itemIds" must be a non-empty array of item ids.');
  }
  const date = normaliseDate(args.date);
  const byId = new Map(store.items.map((item) => [item.id, item]));
  const unknown = args.itemIds.filter((id) => !byId.has(id));
  if (unknown.length > 0) {
    throw new ToolError(`Unknown item id(s): ${unknown.join(", ")}.`);
  }
  const logged = [];
  for (const id of [...new Set(args.itemIds)]) {
    const item = byId.get(id);
    if (!Array.isArray(item.wears)) item.wears = [];
    if (!item.wears.includes(date)) item.wears.push(date);
    item.wears.sort();
    logged.push({ id: item.id, name: item.name, type: item.type, totalWears: item.wears.length });
  }
  store.outfits.push({ id: randomUUID(), date, itemIds: logged.map((entry) => entry.id) });
  saveStore(store);
  return { date, logged, outfitsLogged: store.outfits.length };
}

function countBy(values) {
  const counts = {};
  for (const value of values) {
    if (!value) continue;
    counts[value] = (counts[value] || 0) + 1;
  }
  return counts;
}

function toolWardrobeStats() {
  const items = store.items;
  const wearCount = (item) => (Array.isArray(item.wears) ? item.wears.length : 0);
  const summarise = (item) => ({
    id: item.id,
    name: item.name,
    type: item.type,
    wears: wearCount(item),
    lastWorn: wearCount(item) > 0 ? [...item.wears].sort().at(-1) : null,
  });
  const byWearsDesc = [...items].sort(
    (a, b) => wearCount(b) - wearCount(a) || a.name.localeCompare(b.name),
  );
  return {
    totalItems: items.length,
    byType: countBy(items.map((item) => item.type)),
    byColor: countBy(items.map((item) => String(item.color || "").toLowerCase())),
    byOccasion: countBy(items.flatMap((item) => item.occasions || [])),
    favourites: items.filter((item) => item.favourite).length,
    totalWears: items.reduce((sum, item) => sum + wearCount(item), 0),
    outfitsLogged: store.outfits.length,
    neverWorn: items.filter((item) => wearCount(item) === 0).map(summarise),
    mostWorn: byWearsDesc.slice(0, 5).filter((item) => wearCount(item) > 0).map(summarise),
    leastWorn: [...byWearsDesc].reverse().slice(0, 5).map(summarise),
  };
}

const TOOL_HANDLERS = {
  list_wardrobe: toolListWardrobe,
  add_item: toolAddItem,
  suggest_outfit: toolSuggestOutfit,
  log_worn: toolLogWorn,
  wardrobe_stats: toolWardrobeStats,
};

// ---------------------------------------------------------------------------
// JSON-RPC 2.0 over stdio
// ---------------------------------------------------------------------------

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function sendResult(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function sendError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

function handleToolCall(id, params) {
  const name = params?.name;
  const args = params?.arguments ?? {};
  const handler = TOOL_HANDLERS[name];
  if (!handler) {
    sendResult(id, {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    });
    return;
  }
  try {
    const result = handler(args && typeof args === "object" ? args : {});
    sendResult(id, {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
      isError: false,
    });
  } catch (error) {
    sendResult(id, {
      content: [{ type: "text", text: error.message }],
      isError: true,
    });
  }
}

function handleMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    sendError(null, -32600, "Invalid Request");
    return;
  }
  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;

  switch (method) {
    case "initialize":
      if (!isNotification) {
        sendResult(id, {
          protocolVersion:
            typeof params?.protocolVersion === "string"
              ? params.protocolVersion
              : DEFAULT_PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
        });
      }
      return;
    case "notifications/initialized":
    case "notifications/cancelled":
      return; // Notifications never get a reply.
    case "ping":
      if (!isNotification) sendResult(id, {});
      return;
    case "tools/list":
      if (!isNotification) sendResult(id, { tools: TOOLS });
      return;
    case "tools/call":
      if (!isNotification) handleToolCall(id, params);
      return;
    default:
      if (!isNotification) sendError(id, -32601, `Method not found: ${method}`);
  }
}

const lines = createInterface({ input: process.stdin, terminal: false });
lines.on("line", (line) => {
  const text = line.trim();
  if (!text) return;
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    sendError(null, -32700, "Parse error");
    return;
  }
  if (Array.isArray(message)) {
    for (const entry of message) handleMessage(entry);
  } else {
    handleMessage(message);
  }
});
