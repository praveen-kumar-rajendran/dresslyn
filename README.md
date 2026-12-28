# Dresslyn

**Your AI dresser. Photograph your clothes, connect your own AI, and get a daily outfit matched to the occasion and the weather.**


> **Two ways to get AI suggestions:** in the PWA app, connect your AI in the **AI Hub** tab — that connection is needed for AI matching, photo auto-tagging and stylist chat (without it, built-in styling rules still match outfits, no AI needed). Or skip the app entirely and use the **Dresslyn skill** directly inside Muse, Claude, Gemini or ChatGPT — see "Download the skill" below.

Dresslyn runs everywhere — Windows, Mac, iPhone and Android — with no server, no accounts and no subscriptions. Your wardrobe and your AI key stay on your device. There is no Dresslyn backend to call home to, because there isn't one.

> **Live app:** [https://praveen-kumar-rajendran.github.io/dresslyn/](https://praveen-kumar-rajendran.github.io/dresslyn/) — open it on any device, then choose "Add to Home Screen" / "Install app".
>
> **Repository:** [https://github.com/praveen-kumar-rajendran/dresslyn](https://github.com/praveen-kumar-rajendran/dresslyn)
>
> **Guides:** [Install guide](docs/INSTALL.md) · [PDF user guide](docs/Dresslyn-User-Guide.pdf) · [Guide source](docs/user-guide.html)

**First open:** Dresslyn asks *Menswear / Womenswear / Both* so demo clothes and matching fit your wardrobe. Change anytime in the AI Hub.

## Where is the app screen (UI)?

Dresslyn can be used in two ways: as a **visual app with a screen** (wardrobe grid, outfit cards and buttons), or as a **chat stylist inside your AI app** (words only, no Dresslyn screen). Here is exactly where you see what:

| Where you use Dresslyn | Do you get an app screen? | How to see / use it |
|---|---|---|
| **Phone (iPhone / Android)** | **Yes — full visual UI** | Open [https://praveen-kumar-rajendran.github.io/dresslyn/](https://praveen-kumar-rajendran.github.io/dresslyn/) in Safari (iPhone) or Chrome (Android), then **Add to Home Screen** / **Install app**. You get the full Dresslyn screen: wardrobe grid, outfit cards and buttons. Works without AI too. |
| **Windows / Mac** | **Yes — full visual UI** | Open the same link in Chrome/Edge and click the **Install app** icon in the address bar — Dresslyn opens in its own desktop app window. Or simply use it in a browser tab. |
| **Claude / Gemini / ChatGPT mobile skill** | **No app screen — chat only** | The skill lives inside your AI app's chat. Send clothing photos, ask in words, and get answers as text. There is no wardrobe grid or buttons inside Claude/Gemini/ChatGPT. For the visual UI, tap the app link above and install Dresslyn on your phone; your wardrobe moves between chat and app via export/import. |
| **Muse (mobile)** | **Yes, inside Muse** | Your Muse can build a wardrobe Space — a real visual screen — on its computer, which opens inside the Muse app on your phone. You can also install the phone app from the link above. |
| **Desktop AI agents** (Claude Code, Codex, Gemini CLI, Cursor) | **Yes — full visual UI** | Install the skill and tell your agent "Set up my dress app." It sets Dresslyn up on your computer and opens the full UI locally in your browser. |
| **Local MCP server** | **No screen of its own** | It is the engine desktop agents talk to behind the scenes — it reads and updates your wardrobe file. You see results through your agent or the app screen, not in the MCP itself. |

> **Want the visual app? Install from the app link. Want to just chat with a stylist? Use the skill in your AI app. Both share the same wardrobe via export/import.**

![Dresslyn on mobile — today's outfit](docs/images/mobile-hero.png)

![Dresslyn wardrobe on desktop](docs/images/desktop-wardrobe.png)

![Dresslyn AI Hub — connect your own AI](docs/images/mobile-ai.png)

## Why

Most of us own plenty of clothes and still stare at the wardrobe every morning. Dresslyn remembers what you own, what you wore recently, and what goes together — then decides for you, with reasons.

- **AI-first matching** — connect your own AI and it styles from your actual wardrobe, explains why the combination works, and chats like a stylist ("office look but relaxed, no black today").
- **Photo auto-tagging** — snap a shirt; your AI detects type, colour, pattern, formality and suitable occasions. You just confirm.
- **Bring your own AI** — one-click OpenRouter sign-in (free models included), or paste a key for OpenAI, Gemini, Groq, DeepSeek, any OpenAI-compatible endpoint, or a local model via Ollama / LM Studio.
- **No AI? Still works** — built-in styling rules handle colour harmony, occasion, weather layers and recent-repeat avoidance. AI is an upgrade, not a requirement.
- **Everyday wardrobe tools** — occasions (office, casual, date, travel, party), manual or city weather, shuffle for alternatives, saved favourite outfits, favourites, wear history with recent-repeat avoidance, search/filter, edit/delete, and export/import JSON backup.
- **Light and dark mode** — follows your device setting, with a toggle in the header.
- **Private by design** — wardrobe photos live in your browser on your device. Daily matching sends your AI only item names/tags, occasion and weather. Tagging sends the single photo you choose. Keys never leave the device except to the provider you chose.

## Three doors, same wardrobe

| Door | Who it's for | How |
|---|---|---|
| **1. Web app (PWA)** | Everyone — Windows, Mac, iPhone, Android | Open [https://praveen-kumar-rajendran.github.io/dresslyn/](https://praveen-kumar-rajendran.github.io/dresslyn/), then install it to the home screen / desktop. |
| **2. Agent skill** | Desktop agents and mobile AI apps | Desktop: install the skill and your agent sets the app up on your machine. Mobile (Claude / Gemini / ChatGPT / Muse): add the skill package and it becomes your in-chat stylist. |
| **3. Local MCP** | Desktop agents | A small local tool server your agent calls to read/update your wardrobe. Runs on your computer only. |

## Install quick-start

- **iPhone/iPad:** open the app in Safari → Share → **Add to Home Screen**.
- **Android:** open in Chrome → menu → **Install app**.
- **Windows:** open in Edge/Chrome → address-bar install icon (or menu → Apps → Install).
- **Mac:** Safari → File → **Add to Dock**, or Chrome's install icon.

Full step-by-step for every platform, the skill and MCP doors, AI connection and troubleshooting: [docs/INSTALL.md](docs/INSTALL.md) or the [PDF user guide](docs/Dresslyn-User-Guide.pdf).

## Install the skill

Desktop agents (Claude Code, Codex, Gemini CLI, Copilot, Cursor and other Agent Skills-compatible tools):

```bash
npx skills add praveen-kumar-rajendran/dresslyn
```

Then tell your agent: **"Set up my dress app."** It will serve the app locally, configure the local MCP server, help you connect your AI, and import your wardrobe.

Mobile AI apps — packages are built into `dist/` by `node scripts/package.mjs`:

- **Claude** — upload `dist/dresslyn-skill.zip` once on web/desktop (Customize → Skills → Upload). It syncs to your account and appears in the mobile app.
- **Gemini** — upload `dist/gemini-skill.md` under Customize → Skills, or share the skill. Pair it with a daily Task schedule for a morning outfit.
- **ChatGPT** — add `dist/chatgpt-plugin.zip` from the Plugins page on the web; the skill then works in the mobile app too. _(Plugin packaging format changes often — verify against current OpenAI docs before publishing.)_
- **Muse** — send your Muse the text in `dist/muse-install-prompt.txt`; it installs the skill and sets up your wardrobe on its computer, usable from iPhone, Android or web.
- **Any other AI** — paste `dist/any-ai-prompt.txt` into a chat/project and it will act as your stylist.

## Local MCP server

```bash
node mcp/server.mjs   # stdio MCP server; wardrobe file via DRESSLYN_DATA
```

Tools: `list_wardrobe`, `add_item`, `suggest_outfit`, `log_worn`, `wardrobe_stats`. Config snippets for Claude Code, Codex, Gemini CLI and Cursor are in [`mcp/README.md`](mcp/README.md). It only reads/writes a JSON file on your machine.

## Run the web app locally

Any static server works — there is no build step:

```bash
python3 -m http.server 8841
# or: npx serve .
```

Open `http://localhost:8841`. A demo wardrobe is seeded on first run so you can try matching immediately; clear it from the banner when you add your own clothes.

## Connect your AI

Open the **AI Hub** tab:

1. **OpenRouter one-click** — sign in, approve, done. Dresslyn receives a key for your account and stores it only in your browser. Free models are the default.
2. **Paste a key** — presets for OpenAI, Gemini, Groq, DeepSeek and any custom OpenAI-compatible base URL. Vision model (photo tagging) and text model (matching/chat) are set separately and editable.
3. **Local AI** — Ollama (`http://localhost:11434/v1`) or LM Studio (`http://localhost:1234/v1`) on the same computer. Private, free, offline. If the connection test fails, enable CORS in the local server's settings (Ollama: allow this site's origin; LM Studio: "Enable CORS").

Disconnect any time in the AI Hub — it wipes the key from the device.

## Privacy

- No backend, no accounts, no analytics, no tracking.
- Wardrobe data: browser storage on your device; export/import JSON backups from the Wardrobe tab.
- AI calls go from your browser directly to the provider you connected, with your key.
- Weather lookup (optional, by city name) uses the free Open-Meteo API with no key.

## Roadmap

- AI try-on pictures (needs a paid image model on your connected AI — image generation has no free tier)
- Calendar-aware occasion detection
- Packing lists for trips from your wardrobe
- Optional sync between devices

## Project layout

```
index.html, styles.css, app.js   the PWA (no build step, GitHub Pages-ready)
manifest.webmanifest, sw.js      installable + offline shell
assets/                          app icons
skills/dresslyn/               Agent Skill (SKILL.md + references)
mcp/                             local MCP server + tests
scripts/package.mjs              builds dist/ skill packages for each AI app
docs/INSTALL.md                  per-platform install guide
docs/Dresslyn-User-Guide.pdf     printable PDF user guide
docs/user-guide.html             source used to generate the PDF
docs/images/                     screenshots used in the guides
```

## Licence

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Praveen Kumar.
## Download the skill

- Claude / desktop agents: https://praveen-kumar-rajendran.github.io/dresslyn/dist/dresslyn-skill.zip
- Gemini: https://praveen-kumar-rajendran.github.io/dresslyn/dist/gemini-skill.md
- ChatGPT (experimental): https://praveen-kumar-rajendran.github.io/dresslyn/dist/chatgpt-plugin.zip
- Muse: https://praveen-kumar-rajendran.github.io/dresslyn/dist/muse-install-prompt.txt
- Any other AI: https://praveen-kumar-rajendran.github.io/dresslyn/dist/any-ai-prompt.txt


**Updating never deletes your wardrobe.** App/skill updates replace code and instructions only — your photos and wardrobe data stay where they are (device / local file / your AI chat). Still, export a backup before big updates.


**Your photos: one-time upload, local copy.** Upload each clothing photo once; Dresslyn keeps a local copy on your device (app) or your computer/AI chat (skill) — there is no Dresslyn server copy, and updates never delete it. But if you delete app data, clear browser storage, delete the AI chat or local wardrobe file, that copy is gone and photos must be uploaded again. Export a backup regularly (Wardrobe → Export backup) and Import to restore.
