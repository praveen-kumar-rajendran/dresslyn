#!/usr/bin/env node
// Dresslyn packaging script — zero dependencies, Node 18+.
//
// Builds dist/ from skills/dresslyn/:
//   dresslyn-skill.zip    Agent Skills package (dresslyn/SKILL.md + references)
//   gemini-skill.md         plain copy of SKILL.md for Gemini
//   chatgpt-plugin.zip      best-effort plugin package (manifest + skill)
//   muse-install-prompt.txt copy-paste setup prompt for the Muse app
//   any-ai-prompt.txt       copy-paste prompt embedding the core instructions
//
// ZIP files are written directly in this script (store method, CRC32),
// so no npm packages are needed:  node scripts/package.mjs

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(root, "skills", "dresslyn");
const distDir = path.join(root, "dist");

// ---------------------------------------------------------------- CRC32
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------- ZIP writer
// Store method (no compression): simple, valid, and readable everywhere.
// Fixed DOS timestamp keeps builds reproducible.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01

function zip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name.replaceAll("\\", "/"), "utf8");
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // local file header signature
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // flags: UTF-8 names
    local.writeUInt16LE(0, 8); // method: store
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18); // compressed size
    local.writeUInt32LE(data.length, 22); // uncompressed size
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28); // extra field length
    chunks.push(local, name, data);

    const header = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0); // central directory signature
    header.writeUInt16LE(20, 4); // version made by
    header.writeUInt16LE(20, 6); // version needed
    header.writeUInt16LE(0x0800, 8); // flags: UTF-8 names
    header.writeUInt16LE(0, 10); // method: store
    header.writeUInt16LE(DOS_TIME, 12);
    header.writeUInt16LE(DOS_DATE, 14);
    header.writeUInt32LE(crc, 16);
    header.writeUInt32LE(data.length, 20);
    header.writeUInt32LE(data.length, 24);
    header.writeUInt16LE(name.length, 28);
    // extra/comment/disk/internal-attrs lengths stay 0
    header.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs: regular file 0644
    header.writeUInt32LE(offset, 42); // local header offset
    central.push(header, name);

    offset += local.length + name.length + data.length;
  }

  const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory signature
  end.writeUInt16LE(entries.length, 8); // entries on this disk
  end.writeUInt16LE(entries.length, 10); // entries total
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16); // central directory offset

  return Buffer.concat([...chunks, ...central, end]);
}

// ---------------------------------------------------------------- helpers
async function listFiles(dir, prefix = "") {
  const found = [];
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...(await listFiles(path.join(dir, entry.name), rel)));
    else if (entry.isFile()) found.push(rel);
  }
  return found;
}

async function writeOut(name, data) {
  await writeFile(path.join(distDir, name), data);
  const size = Buffer.isBuffer(data) ? data.length : Buffer.byteLength(data, "utf8");
  console.log(`dist/${name} (${size} bytes)`);
}

// ---------------------------------------------------------------- build
const skillFiles = await listFiles(skillDir);
if (!skillFiles.includes("SKILL.md")) {
  throw new Error(`SKILL.md not found in ${skillDir}`);
}
const skillContents = new Map();
for (const rel of skillFiles) {
  skillContents.set(rel, await readFile(path.join(skillDir, rel)));
}
const skillMd = skillContents.get("SKILL.md").toString("utf8");

await mkdir(distDir, { recursive: true });

// 1. Agent Skills package: top-level dresslyn/ folder with SKILL.md + references.
const skillZip = zip(
  skillFiles.map((rel) => ({ name: `dresslyn/${rel}`, data: skillContents.get(rel) })),
);
await writeOut("dresslyn-skill.zip", skillZip);

// 2. Gemini: the same skill as a single markdown file.
await writeOut("gemini-skill.md", skillMd);

// 3. ChatGPT plugin package (best effort).
//    NOTE: verify the manifest shape and install flow against OpenAI's
//    current plugin documentation before publishing; plugin formats change.
const pluginManifest = {
  name: "dresslyn",
  version: "0.1.0",
  description:
    "Catalogue your clothes from photos and get a daily outfit suggestion with reasoning. Wardrobe data stays with the user and exports as Dresslyn JSON.",
  author: { name: "Dresslyn" },
  skills: ["./skills/dresslyn"],
  interface: {
    displayName: "Dresslyn",
    shortDescription: "Your wardrobe, catalogued. One good outfit a day.",
    longDescription:
      "Send photos of your clothes to catalogue them with type, colour, pattern, occasion, season and formality tags. Ask what to wear and get one complete outfit with brief reasoning, avoiding recent repeats. Export the wardrobe as Dresslyn JSON for the Dresslyn web app.",
    category: "Lifestyle",
    capabilities: ["Read", "Write"],
    defaultPrompt: [
      "Catalogue these clothes from my photos.",
      "What should I wear today?",
      "Export my wardrobe as Dresslyn JSON.",
    ],
  },
};
const pluginReadme = [
  "Dresslyn plugin package (best effort)",
  "",
  "This package bundles the Dresslyn skill under skills/dresslyn/",
  "with plugin manifests at .codex-plugin/plugin.json and plugin.json.",
  "",
  "VERIFY BEFORE PUBLISHING: plugin manifest fields, folder layout, and",
  "install steps change over time. Check this package against OpenAI's",
  "current plugin documentation and adjust the manifest if needed.",
  "If plugins are not available on the user's plan, the same workflow",
  "works by pasting dist/any-ai-prompt.txt into a chat instead.",
  "",
].join("\n");
const pluginZip = zip([
  { name: ".codex-plugin/plugin.json", data: `${JSON.stringify(pluginManifest, null, 2)}\n` },
  { name: "plugin.json", data: `${JSON.stringify(pluginManifest, null, 2)}\n` },
  { name: "README-VERIFY.txt", data: pluginReadme },
  ...skillFiles.map((rel) => ({
    name: `skills/dresslyn/${rel}`,
    data: skillContents.get(rel),
  })),
]);
await writeOut("chatgpt-plugin.zip", pluginZip);

// 4. Muse install prompt: paste into the Muse app to set Dresslyn up.
const musePrompt = `Set up Dresslyn for me, please.

Dresslyn is my personal wardrobe and daily-outfit assistant: catalogue my
clothes from photos, then suggest one good outfit a day with brief reasoning.

Please do this, step by step, and confirm each step before moving on:

1. Get the Dresslyn code from the GitHub repository
   praveen-kumar-rajendran/dresslyn (https://github.com/praveen-kumar-rajendran/dresslyn).
   The live web app is https://praveen-kumar-rajendran.github.io/dresslyn/
   Fetch a local copy onto your computer; do not publish or push anything.
2. Serve the web app (PWA) locally, e.g. "npx serve ." or
   "python3 -m http.server 8000" from the repo folder, and give me the
   link plus phone install steps (iPhone Safari: Share -> Add to Home
   Screen; Android Chrome: menu -> Install app).
3. Configure the local MCP server from mcp/server.mjs in the repo, with
   DRESSLYN_DATA pointing at a data folder outside the repo, and verify
   it by listing my wardrobe (empty at first is fine).
4. Help me connect my own AI for photo tagging and outfit matching:
   OpenRouter sign-in inside the app, or my own pasted key, or a local
   Ollama/LM Studio endpoint. Keys stay on my device — never ask me to
   paste a key into chat, and never commit keys or wardrobe data.
5. Ask me for photos of my clothes, tag each item (type, colour, pattern,
   occasions, seasons, formality), show me the tags to correct, and save
   the wardrobe. Keep it exportable as Dresslyn JSON:
   {"version":1,"items":[{"id":"item-001","name":"Navy checked shirt","type":"shirt","color":"navy","pattern":"checked","occasions":["work"],"seasons":["all"],"formality":"smart-casual","favourite":false,"wears":[]}],"outfits":[]}
6. After setup, be my daily stylist: when I ask what to wear, check the
   occasion, weather, and what I wore recently, suggest one complete
   outfit from my wardrobe, explain briefly why it works, and record what
   I actually wore.

7. HARD RULE for any Space or interface you create for Dresslyn: use the
   official Dresslyn UI design exactly - ink #171412, warm cream #f6f1ea,
   terracotta #c05621, Georgia serif headlines with italic terracotta
   accent, serif D hanger-hook logo, Today/Wardrobe/Add/AI Hub layout,
   lookbook outfit card with dashed stitched frame. Best: reuse the repo's
   index.html/styles.css/app.js. Never invent a plainer design; I should
   not need to ask for design improvements afterwards. Also ask me
   "What do you wear? Menswear / Womenswear / Both" at first setup and
   match accordingly.

Safety: ask before deleting anything, never share my photos or wardrobe
anywhere, and never commit wardrobe data or keys to git.
`;
await writeOut("muse-install-prompt.txt", musePrompt);

// 5. Any-AI prompt: self-contained copy-paste instructions with the core
//    skill text embedded, for chat apps without a skill system.
const anyAiPrompt = `You are my Dresslyn stylist. Follow the instructions below for this
whole conversation. Start by asking me to send photos of my clothes (one
item per photo works best), or ask what I want to wear today if I have
already catalogued my wardrobe with you.

----- BEGIN DRESSLYN INSTRUCTIONS -----

${skillMd.trim()}

----- END DRESSLYN INSTRUCTIONS -----
`;
await writeOut("any-ai-prompt.txt", anyAiPrompt);

console.log("Done. Skill files packaged:", skillFiles.join(", "));
