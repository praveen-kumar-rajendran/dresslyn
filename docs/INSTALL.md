# Installing Dresslyn

> **Live app:** https://praveen-kumar-rajendran.github.io/dresslyn/
>

> **Two ways to get AI suggestions:** in the PWA app, connect your AI in the **AI Hub** tab — that connection is needed for AI matching, photo auto-tagging and stylist chat (without it, built-in styling rules still match outfits, no AI needed). Or skip the app entirely and use the **Dresslyn skill** directly inside Muse, Claude, Gemini or ChatGPT — see "Download the skill" below.

> **Repository:** https://github.com/praveen-kumar-rajendran/dresslyn

Prefer a printable guide? See [Dresslyn-User-Guide.pdf](Dresslyn-User-Guide.pdf).

Dresslyn has no server and no accounts. Pick the door that fits how you already use AI — you can use several; the wardrobe JSON format is the same everywhere.

**First open:** Dresslyn asks *Menswear / Womenswear / Both* so demo clothes and matching fit your wardrobe. Change anytime in the AI Hub.

## Where is the app screen (UI)?

Dresslyn can be used in two ways: as a **visual app with a screen** (wardrobe grid, outfit cards and buttons), or as a **chat stylist inside your AI app** (words only, no Dresslyn screen). Here is exactly where you see what:

| Where you use Dresslyn | Do you get an app screen? | How to see / use it |
|---|---|---|
| **Phone (iPhone / Android)** | **Yes — full visual UI** | Open https://praveen-kumar-rajendran.github.io/dresslyn/ in Safari (iPhone) or Chrome (Android), then **Add to Home Screen** / **Install app**. You get the full Dresslyn screen: wardrobe grid, outfit cards and buttons. Works without AI too. |
| **Windows / Mac** | **Yes — full visual UI** | Open the same link in Chrome/Edge and click the **Install app** icon in the address bar — Dresslyn opens in its own desktop app window. Or simply use it in a browser tab. |
| **Claude / Gemini / ChatGPT mobile skill** | **No app screen — chat only** | The skill lives inside your AI app's chat. Send clothing photos, ask in words, and get answers as text. There is no wardrobe grid or buttons inside Claude/Gemini/ChatGPT. For the visual UI, tap the app link above and install Dresslyn on your phone; your wardrobe moves between chat and app via export/import. |
| **Muse (mobile)** | **Yes, inside Muse** | Your Muse can build a wardrobe Space — a real visual screen — on its computer, which opens inside the Muse app on your phone. You can also install the phone app from the link above. |
| **Desktop AI agents** (Claude Code, Codex, Gemini CLI, Cursor) | **Yes — full visual UI** | Install the skill and tell your agent "Set up my dress app." It sets Dresslyn up on your computer and opens the full UI locally in your browser. |
| **Local MCP server** | **No screen of its own** | It is the engine desktop agents talk to behind the scenes — it reads and updates your wardrobe file. You see results through your agent or the app screen, not in the MCP itself. |

> **Want the visual app? Install from the app link. Want to just chat with a stylist? Use the skill in your AI app. Both share the same wardrobe via export/import.**

## Web app (works on every device)

Open https://praveen-kumar-rajendran.github.io/dresslyn/ in your browser, then install it so it behaves like a native app:

- **iPhone / iPad (Safari):** Share button → **Add to Home Screen** → Add.
- **Android (Chrome):** menu (⋮) → **Install app** (or "Add to Home screen").
- **Windows (Edge/Chrome):** address-bar install icon, or menu → **Apps → Install Dresslyn**. It gets a Start-menu entry and its own window.
- **Mac (Safari/Chrome):** Safari: File → **Add to Dock**. Chrome: address-bar install icon.

First run seeds a small demo wardrobe so matching works immediately. Add your own pieces (Add item → photo), connect your AI in the AI Hub, then clear the demo from the banner on the Today tab.

Your wardrobe is stored in that browser on that device. To move devices: Wardrobe → **Export backup**, then **Import** on the other device.

## Connect your AI (AI Hub tab)

1. **OpenRouter one-click (recommended):** tap **Connect with OpenRouter**, sign in and approve. Free models are used by default; your key is stored only in your browser.
2. **Paste a key:** choose a preset (OpenAI, Gemini, Groq, DeepSeek) or a custom OpenAI-compatible base URL, paste your key, confirm the vision/text model names, Save, then **Test connection**.
3. **Local AI:** run Ollama or LM Studio on the same computer, pick the preset, Save, Test. If the test fails, enable CORS in the local server (Ollama: allow this site's origin in its settings; LM Studio: server settings → **Enable CORS**). Local AI only works when Dresslyn is opened on that same computer.

Disconnect any time: AI Hub → **Disconnect & wipe key**.

## Agent skill — desktop agents

For Claude Code, Codex, Gemini CLI, GitHub Copilot, Cursor and other Agent Skills-compatible tools:

```bash
npx skills add praveen-kumar-rajendran/dresslyn
```

Then ask your agent: **"Set up my dress app."** Following the skill, the agent will:

1. Download this project and serve the web app locally, then open it in your browser.
2. Install and configure the local MCP server (`mcp/server.mjs`) so it can read/update your wardrobe file directly.
3. Help you connect your AI (OpenRouter sign-in, a pasted key, or a local model).
4. Import your wardrobe (photos or a Dresslyn backup JSON) and suggest today's outfit.

After setup, daily use is just asking: *"What should I wear today? Office, 24°C."*

## Skill — mobile AI apps

You don't need the web app open to get dressed. Install the Dresslyn skill in the AI app already on your phone and it becomes your in-chat stylist. **Important: the skill is chat only — there is no Dresslyn app screen, wardrobe grid or buttons inside Claude, Gemini or ChatGPT.** You send photos and ask in words; answers come back as text. If you want the visual app screen on your phone, install Dresslyn from the app link at the top of this guide (Add to Home Screen / Install app) — the wardrobe moves between chat and app via export/import. (Muse is the exception: your Muse can build a wardrobe Space screen that opens inside the Muse app.) Build the packages once with `node scripts/package.mjs` (outputs in `dist/`), or download them from the project's releases.

### How it works in chat (every app)

1. **Install once** with the steps for your app below. The skill lives in your AI account, so it follows you to every phone and computer where you're signed in.
2. **First-time setup:** open a chat, call the skill, and send photos of your clothes — one item per photo works best, laid flat or hanging, in good light. The AI replies with tags for each piece (type, colour, pattern, formality, occasions); confirm or correct them. It keeps the confirmed list as your wardrobe.
3. **Daily use:** ask in plain words, with occasion and weather. It picks from your wardrobe, avoids recent repeats, and explains the combination:
   - *"What should I wear to office today? 28°C and sunny."*
   - *"Add this shirt"* (with a photo) · *"Shuffle, something else"* · *"I wore the navy shirt today"* · *"Date night tonight, smart but relaxed."*
4. **Moving wardrobe between chat and the web app:** ask your AI *"Export my wardrobe as Dresslyn JSON"*, save the file, then web app → Wardrobe → **Import**. The other way: web app → Wardrobe → **Export backup**, attach the JSON to your AI chat with *"Import this wardrobe."* Same format everywhere; photos stay on your device, the JSON carries names and tags.

**Honest limits:** a skill lives in your AI account, not in your phone's operating system. It cannot install a native app on your phone, and it only knows the clothes you show it. For the full visual wardrobe, install the web app to your home screen (above) and use both together.

### Claude (iPhone / Android / web)

1. Get `dist/dresslyn-skill.zip` from the project.
2. On web or desktop: **Customize → Skills → + → Create skill → Upload a skill**, choose the zip. Upload is a web/desktop step; you only do it once.
3. The skill syncs to your account and appears in the Claude app on iPhone and Android automatically.
4. First setup: start a chat, say *"Use the dresslyn skill — here are my clothes"*, send clothing photos a few at a time, and confirm the tags Claude proposes.
5. Daily: *"What should I wear to office today? 28°C"*, *"Shuffle, something else"*, *"I wore the navy shirt today"* (so repeats are avoided). Export/import uses the Dresslyn JSON as described above.

### Gemini (iPhone / Android / web)

1. Get `dist/gemini-skill.md` from the project.
2. In Gemini: **Customize → Skills → Create**, upload the file and save. This works from the mobile app or the web (or open a shared Dresslyn skill link and accept it).
3. Call it with `/dresslyn` (or `@dresslyn`) in any chat, or let Gemini pick it up automatically when you ask about outfits.
4. First setup and daily use follow the shared workflow above: send clothing photos, confirm tags, then ask each morning.
5. **Automatic morning outfit:** switch to **Task** mode and ask: *"Every weekday at 7:30 AM, use the dresslyn skill to pick my office outfit for today's weather and my calendar, and send it to me."* Confirm the schedule Gemini proposes; reply *"Shuffle"* for an alternative.
6. Note: Gemini skills run as instructions plus your files — they can't run scripts that need internet access. Dresslyn's skill is written that way, so nothing is missing.

### ChatGPT (iPhone / Android / web)

1. Get `dist/chatgpt-plugin.zip` from the project.
2. On the web, open **Plugins**, add the zip and install it. The bundled Dresslyn skill then works in Chat and in the ChatGPT mobile app; call it with `@dresslyn`.
3. **Experimental:** ChatGPT plugin packaging rules change often. If the upload is rejected, check OpenAI's current plugin documentation before relying on this route, and repackage with `node scripts/package.mjs` after adjusting `scripts/package.mjs`.
4. **Fallback that always works:** open `dist/any-ai-prompt.txt`, copy the text, and paste it into a new ChatGPT chat (or a Project's instructions) with *"Follow these instructions as my stylist."* Then send clothing photos, confirm tags, and use the same daily prompts and JSON export/import.

### Muse (iPhone / Android / web)

1. Open `dist/muse-install-prompt.txt` and copy the text.
2. Send it to your Muse in chat. Muse installs the Dresslyn skill on its own computer and sets up your wardrobe — no uploads or settings screens. It can also create a Dresslyn space/chat for daily outfits.
3. It works the same from the Muse app on iPhone, Android and the web, because the setup lives with your Muse, not on one phone.
4. First setup: send photos of your clothes in chat; Muse tags them, confirms with you, and keeps the wardrobe list.
5. Daily: *"What should I wear to office today? 28°C"*, *"Add this shirt"*, *"Shuffle, something else"*, *"I wore the navy shirt today."* Ask Muse to export the Dresslyn JSON for the web app, or send it an exported backup to import.

### Any other AI

Paste `dist/any-ai-prompt.txt` into any chat, project or custom-assistant instructions. It carries the full stylist workflow — photo tagging, wardrobe list, daily matching, worn-history and the wardrobe JSON format — so almost any AI app becomes a Dresslyn stylist.

## Local MCP server (desktop agents)

```bash
node mcp/server.mjs
```

Wardrobe file: `$DRESSLYN_DATA` or `./wardrobe.json`. Tools: `list_wardrobe`, `add_item`, `suggest_outfit`, `log_worn`, `wardrobe_stats`. Per-agent configuration snippets (Claude Code, Codex, Gemini CLI, Cursor) are in [`../mcp/README.md`](../mcp/README.md).

The MCP server runs only on your computer and makes no network calls. The skill above installs and configures it for you; manual setup is there if you prefer it.

## Privacy summary

- No Dresslyn server, accounts, analytics or tracking.
- Wardrobe data stays on your device (browser storage, or your local `wardrobe.json` for MCP).
- AI requests go from your device directly to the provider you connected, using your key.
- Optional city weather uses Open-Meteo (no key, no account).

## Using Dresslyn day to day

1. **Today:** pick an occasion (office, casual, date, travel, party), set temperature/condition manually or fetch city weather, then **Match my outfit** (built-in rules) or **Ask my AI stylist** (your connected AI). Shuffle for alternatives, save favourite outfits, and mark pieces worn so recent repeats are avoided.
2. **Wardrobe:** search/filter pieces, mark favourites, log "worn today", edit or delete, and export/import a JSON backup.
3. **Add item:** take or upload a photo, optionally auto-tag it with your AI, confirm name/type/colour/pattern/formality/occasions/seasons, and save.
4. **AI Hub:** connect or disconnect your AI; disconnecting wipes the stored key from the device.
5. **Dark mode:** use the header toggle; Dresslyn otherwise follows your device setting.

## Troubleshooting

- **Demo clothes are mixed with mine:** use **Clear demo** on the Today banner. If you cleared everything by mistake, reload the demo from the empty Wardrobe screen, or import your backup JSON.
- **Ollama connection test fails (CORS):** allow the Dresslyn site's origin in Ollama's settings (for example via its allowed-origins setting), restart Ollama, and test again. Dresslyn must be opened on the same computer running Ollama.
- **LM Studio connection test fails (CORS):** in LM Studio's server settings turn on **Enable CORS**, make sure the local server is running, and test again from the same computer.
- **AI key/model errors:** re-check the preset/base URL and the vision/text model names in the AI Hub, then **Test connection**. Free models rotate and can rate-limit; Dresslyn falls back to built-in rules and labels the result.
- **iPhone storage / app looks reset:** iOS can clear website data for unused sites, and a home-screen app and Safari tab may not share storage. Install to the Home Screen first, add your wardrobe there, and export a backup regularly (Wardrobe → **Export backup**).
- **Moving to a new phone/computer:** export the backup JSON on the old device, open Dresslyn on the new device, then Wardrobe → **Import**. Your AI key is not in the backup — reconnect your AI on the new device.
- **Install option missing:** use Safari on iPhone/iPad (Share → Add to Home Screen) and Chrome/Edge on Android/Windows; in-app browsers often hide install options — open the link in the real browser first.
- **ChatGPT plugin upload rejected:** the plugin package is experimental — verify the current format in OpenAI's plugin documentation before relying on it.
## Download the skill

- Claude / desktop agents: https://praveen-kumar-rajendran.github.io/dresslyn/dist/dresslyn-skill.zip
- Gemini: https://praveen-kumar-rajendran.github.io/dresslyn/dist/gemini-skill.md
- ChatGPT (experimental): https://praveen-kumar-rajendran.github.io/dresslyn/dist/chatgpt-plugin.zip
- Muse: https://praveen-kumar-rajendran.github.io/dresslyn/dist/muse-install-prompt.txt
- Any other AI: https://praveen-kumar-rajendran.github.io/dresslyn/dist/any-ai-prompt.txt


**Updating never deletes your wardrobe.** App/skill updates replace code and instructions only — your photos and wardrobe data stay where they are (device / local file / your AI chat). Still, export a backup before big updates.


**Your photos: one-time upload, local copy.** Upload each clothing photo once; Dresslyn keeps a local copy on your device (app) or your computer/AI chat (skill) — there is no Dresslyn server copy, and updates never delete it. But if you delete app data, clear browser storage, delete the AI chat or local wardrobe file, that copy is gone and photos must be uploaded again. Export a backup regularly (Wardrobe → Export backup) and Import to restore.
