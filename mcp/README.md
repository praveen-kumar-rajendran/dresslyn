# Dresslyn MCP server

A local [Model Context Protocol](https://modelcontextprotocol.io) server that
lets an AI assistant on your own machine work with your Dresslyn wardrobe:
list pieces, add new ones, suggest an outfit for an occasion, record what you
wore, and summarise the collection.

It is a single zero-dependency Node.js script (`server.mjs`, Node 18 or
newer). It speaks newline-delimited JSON-RPC 2.0 over stdio, which is how MCP
clients launch and talk to local servers. There is nothing to install.

## Run it

```sh
node mcp/server.mjs
```

Run from the project root. The server waits for JSON-RPC messages on stdin and
writes replies to stdout, so running it directly in a terminal looks quiet —
that is expected. Normally your MCP client starts it for you; see the client
setup snippets below.

## Data and privacy

- Everything is local. The server makes no network calls, sends no telemetry,
  and needs no account or API key.
- Wardrobe data lives in one JSON file. By default that is `./wardrobe.json`
  relative to the working directory the server starts in. Set the
  `DRESSLYN_DATA` environment variable to use a different path.
- The file is created automatically when it does not exist yet. Its shape:

```json
{
  "version": 1,
  "items": [
    {
      "id": "…",
      "name": "White Oxford shirt",
      "type": "top",
      "color": "white",
      "pattern": "solid",
      "occasions": ["work"],
      "seasons": ["all-season"],
      "formality": 4,
      "favourite": false,
      "wears": ["2026-12-28"]
    }
  ],
  "outfits": [{ "id": "…", "date": "2026-12-28", "itemIds": ["…"] }]
}
```

Item types: `top`, `bottom`, `shoes`, `layer`, `accessory`, `dress`, `other`.
Formality runs from 1 (very casual or athletic) to 5 (formal).

## Tools

| Tool | Arguments | What it does |
| --- | --- | --- |
| `list_wardrobe` | `type` (optional) | Lists items, optionally only one type. |
| `add_item` | `name`, `type`, plus optional `color`, `pattern`, `occasions`, `seasons`, `formality` | Adds one item and returns it with its new id. |
| `suggest_outfit` | `occasion`, `tempC` (optional) | Picks an outfit using colour pairing, formality, season/temperature fit, and recent-wear rotation. Items worn in the last 2 days are skipped when a spare exists. Returns the picks, their ids, and an explanation. |
| `log_worn` | `itemIds`, `date` (optional, ISO date) | Records the items as worn and stores the outfit. |
| `wardrobe_stats` | — | Counts by type, colour and occasion, wear totals, most/least worn, never-worn pieces. |

## Client setup

Replace `/absolute/path/to/dresslyn` with the real path to this project on
your machine, and `/absolute/path/to/wardrobe.json` with wherever you want the
data file kept. Keeping one fixed data path in every client means they all
share the same wardrobe.

### Claude Code

One command registers the server for your user account:

```sh
claude mcp add dresslyn \
  --env DRESSLYN_DATA=/absolute/path/to/wardrobe.json \
  -- node /absolute/path/to/dresslyn/mcp/server.mjs
```

Or commit a project-level `.mcp.json` in the folder where you run Claude Code:

```json
{
  "mcpServers": {
    "dresslyn": {
      "command": "node",
      "args": ["/absolute/path/to/dresslyn/mcp/server.mjs"],
      "env": { "DRESSLYN_DATA": "/absolute/path/to/wardrobe.json" }
    }
  }
}
```

### Codex

Add this to `~/.codex/config.toml`:

```toml
[mcp_servers.dresslyn]
command = "node"
args = ["/absolute/path/to/dresslyn/mcp/server.mjs"]

[mcp_servers.dresslyn.env]
DRESSLYN_DATA = "/absolute/path/to/wardrobe.json"
```

### Gemini CLI

Add this to your Gemini CLI `settings.json` (usually `~/.gemini/settings.json`):

```json
{
  "mcpServers": {
    "dresslyn": {
      "command": "node",
      "args": ["/absolute/path/to/dresslyn/mcp/server.mjs"],
      "env": { "DRESSLYN_DATA": "/absolute/path/to/wardrobe.json" }
    }
  }
}
```

### Cursor

Create `.muse/mcp.json` in your project (or `~/.cursor/mcp.json` for every
project):

```json
{
  "mcpServers": {
    "dresslyn": {
      "command": "node",
      "args": ["/absolute/path/to/dresslyn/mcp/server.mjs"],
      "env": { "DRESSLYN_DATA": "/absolute/path/to/wardrobe.json" }
    }
  }
}
```

After registering the server, restart the client (or reload its MCP servers),
then ask things like "add my navy trousers to the wardrobe", "suggest a work
outfit for 12 degrees", or "log today's outfit as worn".

## Test

```sh
node --check mcp/server.mjs
node mcp/test.mjs
```

The test spawns the server with a temporary data file, runs a full JSON-RPC
session (handshake, tool list, seeding, listing, outfit suggestion, wear
logging, stats), and prints a `PASS` line per check. It never touches your
real wardrobe file.
