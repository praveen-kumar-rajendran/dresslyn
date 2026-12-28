# Dresslyn styling rules

How to turn a catalogued wardrobe into one good outfit suggestion. These
rules work with an AI model connected or as the plain rule-based fallback
when no AI is available. Only ever suggest items the user actually owns.

## Inputs to gather first

1. **Occasion** — work, casual outing, party, formal event, sport, home,
   travel. If unstated, ask; do not guess formal.
2. **Weather** — temperature band (cold / mild / hot) and rain or not. Use
   a weather source if available, otherwise ask the user.
3. **Constraints** — anything the user names: a must-wear item, a banned
   item, dress code, comfort needs, laundry limits.
4. **Recent wears** — items and full outfits worn in the last 3–4 days.

## Colour harmony

- Build around neutrals: navy, charcoal, grey, black, white, beige, cream,
  olive, brown. Neutrals pair with almost everything.
- One statement colour per outfit (for example a maroon shirt or mustard
  top); keep the rest neutral so it reads intentional, not loud.
- One pattern at a time: patterned top + solid bottom, or solid top +
  patterned bottom. Two patterns only if one is very subtle and colours
  clearly match.
- Safe pairings to reach for first: navy + white/grey/beige; black +
  white/grey; olive + beige/cream/navy; brown shoes with navy, beige, or
  olive bottoms; white sneakers with almost any casual outfit.
- Avoid near-miss clashes: navy top with black bottoms (unless clearly
  deliberate), two different reds, brown belt with black shoes.
- Match belt and shoe tones when both are visible. Match metal tones
  (watch, buckle) loosely; do not over-engineer accessories.

## Occasion and formality

- Map the occasion to a target formality: formal event → `formal`; office
  / smart dinner → `smart-casual` to `formal`; everyday outing →
  `casual` to `smart-casual`; sport/home → `casual`.
- Prefer items whose `formality` equals the target; one step away is
  acceptable if the rest of the outfit pulls it back (for example a casual
  t-shirt under a smart jacket). Two steps away is a mismatch — do not
  suggest it without flagging it.
- Check item `occasions` tags as a second signal; tags the user set beat
  your inference.
- When torn between two outfits, pick the one-step-smarter option for
  work and social occasions, and the more comfortable option for travel
  and long days.

## Weather and layers

- **Cold:** add a layer the user owns (jacket, coat, sweater, hoodie),
  prefer full-length bottoms and closed shoes. Layer colour should sit
  quietly over the top.
- **Mild:** a light overshirt or thin jacket is optional; mention it as
  "carry if it cools down" rather than forcing it.
- **Hot:** breathable types, lighter colours, no unnecessary layers.
  Shorts only if the occasion allows them.
- **Rain / monsoon:** avoid suede and white shoes, long hems that drag,
  and light-coloured bottoms that show splashes. Prefer darker bottoms and
  shoes that can get wet. A rain layer if the user owns one.
- Respect item `seasons` tags: do not suggest a heavy winter piece in
  summer heat just because the colours work.

## Rotation and repeats

- Do not repeat a full outfit worn within the last 3–4 days unless the
  user asks for it.
- Rotate individual items too: if a shirt was worn yesterday, prefer a
  different one today when a comparable option exists.
- Favourites (`favourite: true`) may repeat sooner; still avoid the exact
  same full combination back-to-back.
- Small wardrobe exception: if rotation would force a formality or weather
  mismatch, repeat the better outfit and say so plainly.
- After the user confirms what they wore, record the date in each item's
  `wears` so rotation stays honest.

## Completeness check

A suggestion is complete when it names: top, bottom (or a dress), footwear,
and a layer when weather needs one. Add belt/watch/accessory only if the
user owns them and they suit the outfit. Never pad a suggestion with items
that are not in the wardrobe; name the gap instead ("no formal shoes in
your wardrobe — the clean sneakers are the closest option").

## How to present the suggestion

- Lead with the outfit, item names exactly as catalogued.
- Give two or three short reasons: colour pairing, formality fit, weather
  fit, freshness versus recent wears. Plain language, no fashion jargon.
- Offer at most one second option, and only when it is genuinely close or
  the first choice has a caveat.
- End by asking the user to confirm, tweak, or reject — then record what
  they actually wore.

## No-AI fallback order

When matching by rules alone, filter in this order and take the first
complete combination that survives:

1. Items matching the occasion tag or target formality.
2. Items matching the season/weather.
3. Remove items worn in the last 3–4 days (unless the pool empties).
4. Pair colours using the safe pairings above; one pattern maximum.
5. Prefer favourites and least-recently-worn items when still tied.
