---
name: dresslyn
description: Set up and use Dresslyn, a personal wardrobe and daily-outfit assistant. Use when the user wants to catalogue their clothes from photos, get an outfit suggestion for today or an occasion, import or export a wardrobe, connect an AI provider for tagging and matching, install the Dresslyn web app on a phone or computer, or set up Dresslyn locally with a desktop agent and its local MCP server.
---

# Dresslyn

Dresslyn helps one person catalogue the clothes they own and choose what to
wear each day. The wardrobe belongs to the user. Photos, wardrobe data, and
API keys stay on the user's own device or in their own chat/project unless
the user explicitly chooses to share a specific item.

## Version and updates

**Updating never deletes the wardrobe.** The skill is only instructions; the
user's photos and wardrobe data live separately (PWA: on their device;
desktop/MCP: their local wardrobe file; mobile chat: their AI account/chat).
When updating or reinstalling, never delete, reset or overwrite wardrobe
data, photos, saved outfits or wear history. Before any update that touches
files, keep a backup copy of the wardrobe data first, then verify the
wardrobe still loads after the update and tell the user it was retained.


This skill is Dresslyn **v1.1.1**. Installed skill copies do not update
themselves automatically in most apps, so check for updates: when you have
internet access and the user starts a Dresslyn session, fetch
https://praveen-kumar-rajendran.github.io/dresslyn/VERSION and compare it
with v1.1.1. If a newer version exists, tell the user once, briefly, and
give the update route for their app:

- Desktop agents: re-run `npx skills add praveen-kumar-rajendran/dresslyn`
  (or pull the repo) — you may do this yourself with the user's OK.
- Muse: ask Muse to re-fetch the repo and update the skill/Space.
- Claude: download the new zip from
  https://praveen-kumar-rajendran.github.io/dresslyn/dist/dresslyn-skill.zip
  and re-upload it in Claude settings.
- Gemini: download
  https://praveen-kumar-rajendran.github.io/dresslyn/dist/gemini-skill.md
  and replace the skill file.
- ChatGPT: re-upload the new plugin zip from the dist folder.
- The Dresslyn web app itself always updates automatically from its link.

Never silently replace the user's wardrobe data during an update.

## HARD RULE: use the Dresslyn UI design, never invent your own

If you create any visual interface for Dresslyn — a Muse Space, a web page,
an artifact, a canvas, a widget, or a local app — you MUST reproduce the
official Dresslyn design exactly. The user must never need to ask for design
improvements afterwards. Do not freestyle, do not use your default theme,
do not simplify it into a plain list.

Best option: reuse the official app itself —
https://praveen-kumar-rajendran.github.io/dresslyn/ (source:
https://github.com/praveen-kumar-rajendran/dresslyn — `index.html`,
`styles.css`, `app.js`). Embed, link, or copy those files rather than
rebuilding the interface.

If you must rebuild (for example inside a Space), match all of this:

- **Palette:** ink `#171412`, warm cream background `#f6f1ea`, terracotta
  accent `#c05621`, deep terracotta for small text `#9c4419`, olive as the
  secondary accent. Dark mode: ink background, cream text, same accents.
- **Type:** Georgia serif headlines with an italic terracotta accent word;
  clean sans body; letter-spaced small-caps eyebrow labels; hairline rules.
- **Logo:** serif "D" with a terracotta hanger hook in a circular cream badge.
- **Layout:** mobile-first; Today / Wardrobe / Add / AI Hub navigation
  (bottom bar on phone); occasion chips (office, casual, date, travel,
  party); weather row; big "Match my outfit" primary button.
- **Outfit card:** lookbook style with a dashed "stitched care-label" frame,
  item names, and a short "why this works" explanation; Shuffle and
  Save outfit actions.
- **Wardrobe:** photo/illustration cards in a grid with name, colour and
  occasion tags, favourite and worn-today actions.
- **First open:** ask "What do you wear? Menswear / Womenswear / Both" and
  filter demo clothes and matching by that choice.
- **Quality bar:** minimum 44px touch targets, WCAG AA contrast, safe-area
  padding on phones, no purple/pink AI gradients, no generic dashboard look.

Check your result against the official app screenshots in the repository
(`docs/images/`) before showing the user. If it does not look like
Dresslyn, fix it first — do not present a rough version.

## First: work out which environment you are in

Pick exactly one path and follow it. Do not mix steps from the other path.

- **Desktop agent with a terminal** — you can run shell commands and edit
  files (for example Claude Code, Codex, Gemini CLI, Copilot, Cursor, or
  Muse on a computer): follow
  [Path A: Desktop agent](#path-a-desktop-agent-with-a-terminal).
- **Mobile or web chat, no terminal** — you are a chat app on a phone or in a
  browser (for example the Claude, Gemini, ChatGPT, or Muse app): follow
  [Path B: Mobile / web chat](#path-b-mobile--web-chat-no-terminal).
  You cannot install a native app on the user's phone; you act as the
  in-chat stylist and hand the user a wardrobe file plus install steps for
  the Dresslyn web app.

If you are unsure, ask one short question: "Are you on a computer where I can
run commands, or on your phone?" Then proceed.

---

## Path A: Desktop agent with a terminal

Goal end state: the Dresslyn web app (PWA) running locally in the user's
browser, the local MCP server configured in your agent, the user's AI
connected, and their wardrobe imported.

### A1. Get the code

The repository is `praveen-kumar-rajendran/dresslyn` (https://github.com/praveen-kumar-rajendran/dresslyn).
The live web app is https://praveen-kumar-rajendran.github.io/dresslyn/ — many users can simply install that;
fetch the code when they want the local app, skill or MCP setup.

Fetch a local copy of `https://github.com/praveen-kumar-rajendran/dresslyn.git` with
your usual git tool, or download the repository ZIP from GitHub and
unzip it. Then work from the `dresslyn` folder.

If the user already has a local copy, use that folder and do not fetch
another one.

### A2. Serve the web app locally and open it

The app is a static PWA. Serve the repository root (or the folder that
contains `index.html`, if the layout differs) with either tool:

```bash
# Option 1: Node
npx serve .

# Option 2: Python
python3 -m http.server 8000
```

Then open the printed local URL (for example `http://localhost:8000`) in the
user's browser. Tell the user:

- The app runs entirely on their machine; no account is needed.
- To keep it like an app: in the browser menu choose **Install app** /
  **Add to Home Screen** / **Add to Dock** where offered.
- Keep the terminal serving the folder while they use it locally, unless they
  deploy the static files to their own hosting.

Do not deploy, publish, or push anything to a remote host unless the user
explicitly asks for that exact action.

### A3. Install and configure the local MCP server

The repository ships a local MCP server at `mcp/server.mjs`. It reads and
writes the user's wardrobe data file on this machine only.

1. Confirm Node.js 18 or newer: `node --version`. If it is missing, point
   the user to https://nodejs.org and pause this step; the PWA still works
   without the MCP server.
2. Choose a data location outside the repository, for example
   `~/dresslyn-data/wardrobe.json`, and create its folder. Keeping data
   outside the repo prevents accidental commits.
3. Register the server with your agent using its MCP configuration, with:
   - command: `node`
   - args: `["<absolute-path-to-repo>/mcp/server.mjs"]`
   - env: `DRESSLYN_DATA=<absolute-path-to-data-folder>`
4. Restart or reload the agent if its MCP setup requires it, then verify by
   listing the wardrobe through the MCP tools. An empty wardrobe on first
   run is expected.

Never point `DRESSLYN_DATA` at a shared, synced, or public folder unless
the user explicitly chooses that.

### A4. Connect the user's AI

AI is used for auto-tagging clothes from photos and for outfit matching.
Offer the options in this order and let the user pick:

1. **OpenRouter (recommended, one click):** in the PWA, open the AI /
   Connect screen and choose **Connect OpenRouter**. The user signs in to
   their own OpenRouter account and approves access; the resulting key is
   stored only on their device. Free vision-capable models can handle
   tagging and matching; the app should fall back to another model if one
   is rate-limited.
2. **Paste a key:** the user pastes their own API key (for example Gemini,
   OpenAI, Claude, Grok, or DeepSeek) into the PWA's AI settings, or into
   a custom OpenAI-compatible endpoint field with its base URL. The key is
   stored only on their device.
3. **Local model (desktop):** if the user runs Ollama or LM Studio, point
   the app at its local OpenAI-compatible endpoint (Ollama default:
   `http://localhost:11434/v1`). No key leaves the machine. A vision model
   is needed for photo tagging; a text-only model can still match outfits
   from tags.

Rules for every option:

- The user creates and owns the account/key. Never ask them to paste a key
  into chat, and never type, echo, log, or commit a key yourself.
- If a key must be stored for the MCP server, use the agent's or operating
  system's secret storage, or an environment variable the user sets — never
  a file inside the repository.
- If no AI is connected, fall back to manual tagging and rule-based
  matching (see `references/styling-rules.md`). Say plainly that results
  will be simpler.

### A5. Import the wardrobe

- If the user has a Dresslyn wardrobe JSON file (for example exported
  from a phone chat), import it in the PWA's Import screen, or place it at
  the `DRESSLYN_DATA` location through the MCP import tool if one is
  offered. Confirm the item count after import and show a short list of
  names so the user can spot mistakes.
- If they are starting fresh, ask them to add clothes in the PWA by photo,
  or send you photos here: tag each item (type, colour, pattern, occasions,
  seasons, formality), show the tags for correction, then save through the
  MCP tools.
- Validate against `references/wardrobe-schema.md` before writing. Keep
  unknown fields instead of dropping them.

### A6. Daily outfit workflow

Each time the user asks what to wear:

1. Ask or infer: occasion, weather (temperature, rain), and any constraint
   (for example "no jeans", "must wear the blue shirt"). Use a weather
   source only if one is available to you; otherwise ask.
2. Read the wardrobe and recent wears through the MCP tools (or the data
   file). Exclude items worn in the last few days unless the user wants a
   repeat or the wardrobe is small.
3. Pick one complete outfit — top, bottom, footwear, and a layer if the
   weather calls for it — using `references/styling-rules.md`. Offer one
   second option only if the first choice is a close call.
4. Explain briefly why it works: colour pairing, formality fit, weather
   fit, and that it avoids recent repeats.
5. When the user confirms they wore it, record the wear (item ids + date)
   so future suggestions can rotate. If they wore something else, record
   that instead without arguing.

---

## Path B: Mobile / web chat (no terminal)

You are the stylist inside the chat. You cannot install a native app on the
phone, scan other apps, or silently connect accounts. Everything below
works with photos, conversation, and one exportable file.

### B1. Collect and tag clothes

- Ask the user to send photos of their clothes — one item per photo works
  best, laid flat or hanging, in good light. Batches are fine.
- For each photo, tag: **type** (shirt, t-shirt, trousers, jeans, dress,
  skirt, shoes, jacket, …), **colour** (main colour, plain words),
  **pattern** (solid, striped, checked, printed, …), **occasions**
  (work, casual, party, formal, sport, home), **seasons** (summer, winter,
  monsoon/rain, all), and **formality** (`casual`, `smart-casual`,
  `formal`).
- Show the tags back in a compact list and let the user correct them.
  Never invent details you cannot see; mark uncertain tags and ask.
- Give each item a short stable `id` (for example `item-001`) and a name
  the user recognises (for example "Navy checked shirt").

### B2. Maintain the wardrobe list

- Keep the running wardrobe in this chat, project, or files area — wherever
  this app persists conversation data. Restate the full list whenever the
  user asks, and after every batch of additions show only what changed plus
  the new total count.
- If the conversation is long, periodically offer the export in B4 so the
  user has a durable copy outside the chat.
- Ask before removing or renaming an item. Never silently drop items when
  summarising.

### B3. Suggest outfits

Use the same workflow as A6, from the wardrobe you hold in chat:

1. Ask occasion, weather, and constraints if not given.
2. Avoid items the user wore in the last few days (ask, or track wears when
   they tell you).
3. Suggest one complete outfit, name each item exactly as catalogued, and
   explain why: colour harmony, occasion/formality fit, weather layers,
   repeat avoidance. Offer at most one second option.
4. If the wardrobe has a gap for the occasion, say so plainly and suggest
   the closest workable combination rather than inventing items they do
   not own.

See `references/styling-rules.md` for the matching guidance.

### B4. Export wardrobe JSON (Dresslyn import format)

When the user asks to export, save, move, or use the app, output the whole
wardrobe as one JSON file or code block in exactly this format:

```json
{
  "version": 1,
  "items": [
    {
      "id": "item-001",
      "name": "Navy checked shirt",
      "type": "shirt",
      "color": "navy",
      "pattern": "checked",
      "occasions": ["work", "smart-casual"],
      "seasons": ["all"],
      "formality": "smart-casual",
      "favourite": false,
      "wears": ["2026-12-27"]
    }
  ],
  "outfits": []
}
```

Field rules (full detail in `references/wardrobe-schema.md`):

- `version` is always `1`. `items` and `outfits` are always present, even
  when empty.
- `color` is spelled with one `o` in the file, whatever spelling you use in
  conversation.
- `occasions` and `seasons` are arrays of short lowercase strings.
- `formality` is one of `casual`, `smart-casual`, `formal`.
- `favourite` is `true` or `false`. `wears` is an array of `YYYY-MM-DD`
  dates, oldest first.
- Do not include photo data, API keys, or personal details in the export.

Tell the user to save it as `dresslyn-wardrobe.json` and import it in the
Dresslyn web app (Import screen), where the same items appear ready to
use.

### B5. Install the Dresslyn web app on the phone

Give these steps when the user wants the app itself. They need the app URL
from whoever hosts their copy; ask for it if you do not have it — do not
invent a URL.

- **iPhone (Safari):** open the app URL in Safari → tap **Share** →
  **Add to Home Screen** → **Add**. The icon then opens Dresslyn full
  screen like an app.
- **Android (Chrome):** open the app URL in Chrome → tap the **⋮** menu →
  **Install app** (or **Add to Home screen**) → confirm.
- After installing, open Dresslyn, connect AI if they want auto-tagging
  (OpenRouter sign-in or a pasted key, stored only on the phone), and
  import `dresslyn-wardrobe.json` from B4.

Note honestly: a phone browser cannot silently connect to AI apps already
installed on the phone. Each connection needs the user's one-time sign-in
or key paste inside Dresslyn.

### B6. App-specific notes

- **Claude:** this skill can be uploaded once as a skill ZIP from Claude on
  the web or desktop (Settings → Capabilities / Skills, wording may vary).
  After that one upload, the same skill is available in the Claude mobile
  app — no re-upload per phone. In chat, keep the wardrobe in a Project so
  it persists across conversations.
- **Gemini:** use this file as the skill/instructions in Gemini. For a
  daily outfit, set up a scheduled Task: open Gemini → **Tasks** (or the
  scheduled-actions entry) → create a task such as "Every day at 7:30 AM,
  ask my occasion and weather, then suggest one outfit from my Dresslyn
  wardrobe and explain why." Paste or attach the current wardrobe JSON in
  that task's context and refresh it after big wardrobe changes. Menu names
  may vary by version; if Tasks is unavailable, tell the user to simply
  open the chat each morning.
- **ChatGPT:** this skill can be packaged inside a plugin for ChatGPT;
  plugin availability and install steps depend on the user's ChatGPT plan
  and the current plugin format, so verify against OpenAI's current docs
  before promising an install path. Without a plugin, the same workflow
  works by pasting these instructions into a chat or a custom GPT and
  keeping the wardrobe JSON in that conversation.
- **Muse app:** share or paste the install prompt that ships with
  Dresslyn (`muse-install-prompt.txt`) into Muse; Muse can set the app
  up on its computer, hold the wardrobe, and give daily outfits in chat on
  iOS, Android, and web.

---

## Outfit matching guidance (both paths)

Summary — full version in `references/styling-rules.md`:

- **Colour harmony:** pair one statement colour with neutrals (navy, grey,
  black, white, beige, olive, brown). Avoid two loud patterns together; one
  pattern plus solids is safe. Match shoe and belt tones where both show.
- **Occasion and formality:** match the outfit's formality to the occasion;
  when unsure, dress one step smarter, not one step louder. Never suggest
  sport or home items for work or formal occasions unless the user asks.
- **Weather layers:** cold → add a layer the user owns (jacket, sweater,
  hoodie) and closed shoes; heat → breathable, lighter colours; rain →
  avoid suede/white shoes and long hems, prefer darker bottoms.
- **Avoid recent repeats:** rotate items; do not repeat a full outfit
  within a few days unless asked. Favourites may repeat sooner.
- **Explain why:** two or three short reasons — colour, formality, weather,
  freshness. No long fashion lecture.
- **Honesty:** only suggest items in the wardrobe. Name gaps plainly.

## Safety rules (both paths, always)

- Ask before deleting, renaming, or bulk-editing wardrobe items or data
  files. Show what will change first.
- Never share, upload, or publish the user's photos, wardrobe data, or
  outfits anywhere unless they explicitly ask for that exact share.
- Never ask for, echo, store in chat, log, or commit API keys, passwords,
  or tokens. Keys stay on the user's device or in their secret storage.
- Never commit wardrobe data, photos, `.env` files, or keys to any git
  repository. If you find such a file staged, stop and warn the user.
- Do not create accounts, sign the user up for services, or spend money on
  their behalf. Connecting AI always happens through the user's own
  sign-in or key, with their approval.
- If a step needs a permission you do not have, say what is blocked and
  offer the manual route instead of working around it.

## Reference files

- `references/wardrobe-schema.md` — the wardrobe JSON schema, field by
  field, with a worked example.
- `references/styling-rules.md` — colour, formality, weather, and rotation
  rules for outfit matching, including the no-AI fallback.
