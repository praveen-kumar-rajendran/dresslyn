# Dresslyn wardrobe schema

The wardrobe is a single JSON document. It is the interchange format between
the Dresslyn web app (PWA), the local MCP server, and any chat skill that
catalogues clothes. Export it, back it up, and import it anywhere
Dresslyn runs.

## Shape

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
      "occasions": ["work", "casual"],
      "seasons": ["all"],
      "formality": "smart-casual",
      "favourite": true,
      "wears": ["2026-12-20", "2026-12-27"]
    },
    {
      "id": "item-002",
      "name": "Charcoal trousers",
      "type": "trousers",
      "color": "charcoal",
      "pattern": "solid",
      "occasions": ["work", "formal"],
      "seasons": ["all"],
      "formality": "formal",
      "favourite": false,
      "wears": []
    }
  ],
  "outfits": [
    {
      "id": "outfit-001",
      "name": "Office Monday",
      "itemIds": ["item-001", "item-002"],
      "occasions": ["work"],
      "wears": ["2026-12-27"]
    }
  ]
}
```

## Top-level fields

| Field     | Type   | Rules                                                        |
| --------- | ------ | ------------------------------------------------------------ |
| `version` | number | Always `1` for this schema. Reject or migrate anything else. |
| `items`   | array  | Every catalogued clothing item. Present even when empty.     |
| `outfits` | array  | Saved combinations. Present even when empty.                 |

## Item fields

| Field       | Type    | Rules                                                                 |
| ----------- | ------- | --------------------------------------------------------------------- |
| `id`        | string  | Stable and unique within the file, e.g. `item-001`. Never reuse an id for a different item. |
| `name`      | string  | Short human name the owner recognises, e.g. "Navy checked shirt".     |
| `type`      | string  | Lowercase garment type: `shirt`, `t-shirt`, `polo`, `sweater`, `hoodie`, `jacket`, `coat`, `trousers`, `jeans`, `shorts`, `skirt`, `dress`, `shoes`, `sneakers`, `sandals`, `belt`, `watch`, `accessory`, or another short lowercase word if none fits. |
| `color`     | string  | Main colour in plain lowercase words, e.g. `navy`, `off-white`, `olive`. Spelled `color` in the file. For multi-colour items, name the dominant colour and put the rest in `pattern`. |
| `pattern`   | string  | `solid`, `striped`, `checked`, `printed`, `floral`, `plain` (treat as `solid`), or a short description. |
| `occasions` | array   | Short lowercase strings, e.g. `work`, `casual`, `party`, `formal`, `sport`, `home`, `travel`. May be empty if unknown. |
| `seasons`   | array   | Any of `summer`, `winter`, `monsoon`, `all`. Use `["all"]` when the item works year-round. |
| `formality` | string  | Exactly one of `casual`, `smart-casual`, `formal`.                    |
| `favourite` | boolean | `true` for items the owner especially likes; favourites may repeat sooner in suggestions. |
| `wears`     | array   | Dates worn, `YYYY-MM-DD`, oldest first. Empty if never recorded.      |

Optional item fields an implementation may add (preserve them on
round-trip, never drop unknown fields): `photo` (a local file name or data
reference owned by the user), `notes`, `brand`, `size`, `addedAt`
(`YYYY-MM-DD`). Photo data itself does not belong in a shared export.

## Outfit fields

| Field       | Type   | Rules                                                  |
| ----------- | ------ | ------------------------------------------------------ |
| `id`        | string | Stable and unique, e.g. `outfit-001`.                  |
| `name`      | string | Owner-facing name, e.g. "Office Monday".               |
| `itemIds`   | array  | Ids of items in the outfit; every id must exist in `items`. |
| `occasions` | array  | Same vocabulary as item `occasions`.                   |
| `wears`     | array  | Dates worn, `YYYY-MM-DD`, oldest first.                |

## Import and export rules

- Validate before writing: `version` is `1`, ids are unique, outfit
  `itemIds` resolve, `formality` is one of the three values, dates match
  `YYYY-MM-DD`. Report the first problem plainly instead of guessing a fix
  that changes meaning.
- On import, show the item count and a short name list so the owner can
  confirm nothing was lost or duplicated.
- Merging two wardrobes: match on `id` first, then on exact `name` + `type`
  + `color`. Ask before overwriting an existing item; never silently delete
  items that are missing from an import.
- An export must never contain API keys, passwords, tokens, or account
  details. Keep photo data out of exports meant for sharing.
- File name convention: `dresslyn-wardrobe.json`.
