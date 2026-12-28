"use strict";
/* Dresslyn — AI-first personal dresser. No backend: wardrobe + AI key live on this device. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayISO = () => new Date().toISOString().slice(0, 10);

const LS = { items: "dresslyn.items.v1", outfits: "dresslyn.outfits.v1", ai: "dresslyn.ai.v1", seeded: "dresslyn.seeded.v1", style: "dresslyn.style.v1" };
const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let items = load(LS.items, []);
let savedOutfits = load(LS.outfits, []);
let ai = load(LS.ai, null); // {preset, baseUrl, key, visionModel, textModel}
let occasion = "office";
let currentOutfit = null; // {itemIds, why, source}
let pendingPhoto = ""; // data URL being edited
let shuffleSeed = 0;
let stylePref = load(LS.style, ""); // "men" | "women" | "both"

const FORMALITY_LABEL = ["", "1 · very casual", "2 · casual", "3 · smart casual", "4 · smart", "5 · formal"];
const OCCASION_FORMALITY = { office: 4, casual: 2, date: 3, travel: 2, party: 4 };
const TYPE_LABEL = { top: "Top", bottom: "Bottom", shoes: "Shoes", layer: "Layer", dress: "Dress", accessory: "Accessory", other: "Other" };

/* ---------------- demo wardrobe ---------------- */
function demoItems() {
  const d = (name, type, color, hex, pattern, occasions, seasons, formality, favourite) =>
    ({ id: uid() + name.length, name, type, color, colorHex: hex, pattern, occasions, seasons, formality, favourite: !!favourite, image: "", demo: true, wears: [] });
  const list = [
    d("Navy Oxford shirt", "top", "navy", "#1e3a5f", "solid", ["office", "date"], ["all"], 4, true),
    d("White linen shirt", "top", "white", "#f2ede3", "solid", ["office", "casual", "travel"], ["summer"], 3),
    d("Olive crew-neck tee", "top", "olive", "#5b6236", "solid", ["casual", "travel"], ["summer"], 1),
    d("Maroon checked shirt", "top", "maroon", "#6d1f2c", "checked", ["casual", "party"], ["all"], 2),
    d("Black polo", "top", "black", "#1c1c22", "solid", ["casual", "date", "party"], ["all"], 3, true),
    d("Charcoal formal trousers", "bottom", "charcoal", "#3a3f4a", "solid", ["office"], ["all"], 5),
    d("Indigo slim jeans", "bottom", "indigo", "#2b3a67", "solid", ["casual", "date", "travel"], ["all"], 2, true),
    d("Beige chinos", "bottom", "beige", "#c9b18c", "solid", ["office", "casual", "date"], ["all"], 3),
    d("Black joggers", "bottom", "black", "#23232a", "solid", ["travel", "casual"], ["all"], 1),
    d("Tan suede loafers", "shoes", "tan", "#b07a45", "textured", ["office", "date", "party"], ["all"], 4, true),
    d("White sneakers", "shoes", "white", "#eceae4", "solid", ["casual", "travel", "date"], ["all"], 2),
    d("Black derby shoes", "shoes", "black", "#17171c", "solid", ["office", "party"], ["all"], 5),
    d("Camel overcoat", "layer", "camel", "#b98d5e", "solid", ["office", "date", "travel"], ["winter"], 4),
    d("Denim jacket", "layer", "blue", "#3d5a80", "solid", ["casual", "travel"], ["winter", "rainy"], 2),
    d("Steel-strap watch", "accessory", "silver", "#9aa3ad", "solid", ["office", "date", "party"], ["all"], 4, true),
    d("Sage wrap dress", "dress", "olive", "#7d8b5e", "solid", ["date", "party", "casual"], ["summer", "all"], 3, true),
    d("Cream knit top", "top", "cream", "#efe3cf", "textured", ["office", "casual", "date"], ["all"], 3),
    d("Floral midi skirt", "bottom", "maroon", "#8a4252", "floral", ["casual", "date", "party"], ["summer", "all"], 3),
    d("Black wide-leg trousers", "bottom", "black", "#202027", "solid", ["office", "date", "party"], ["all"], 4, true),
    d("Blush ballet flats", "shoes", "tan", "#d9a08c", "solid", ["office", "casual", "date"], ["all"], 3),
    d("Cream cardigan", "layer", "cream", "#e8dcc4", "textured", ["office", "casual", "travel"], ["winter", "all"], 3),
    d("Gold hoop earrings", "accessory", "tan", "#c9a24b", "solid", ["date", "party", "casual"], ["all"], 3),
    d("Canvas tote bag", "accessory", "beige", "#d8c9a8", "solid", ["casual", "travel", "office"], ["all"], 2),
    d("Brown leather belt", "accessory", "brown", "#6b4429", "solid", ["office", "casual"], ["all"], 3),
  ];
  const WOMEN = ["Sage wrap dress","Cream knit top","Floral midi skirt","Black wide-leg trousers","Blush ballet flats","Cream cardigan","Gold hoop earrings"];
  const MEN = ["Navy Oxford shirt","Maroon checked shirt","Black polo","Charcoal formal trousers","Beige chinos","Tan suede loafers","Black derby shoes","Camel overcoat","Brown leather belt"];
  list.forEach(i => i.audience = WOMEN.includes(i.name) ? "women" : MEN.includes(i.name) ? "men" : "both");
  return list;
}
const styleFits = i => !stylePref || stylePref === "both" || !i.audience || i.audience === "both" || i.audience === stylePref;
function setStyle(pref) {
  stylePref = pref; save(LS.style, pref);
  const before = items.length;
  items = items.filter(i => !i.demo || styleFits(i));
  if (items.length === 0) { items = demoItems().filter(styleFits); localStorage.setItem(LS.seeded, "1"); }
  save(LS.items, items);
  document.querySelectorAll("[data-style]").forEach(b => b.classList.toggle("is-active", b.dataset.style === pref));
  $("#styleOverlay").hidden = true;
  renderWardrobe();
  toast(pref === "both" ? "Showing menswear + womenswear." : `Matching ${pref === "men" ? "menswear" : "womenswear"} only. Change anytime in AI Hub.`);
}
if (stylePref && !localStorage.getItem(LS.seeded) && items.length === 0) {
  items = demoItems().filter(styleFits); save(LS.items, items); localStorage.setItem(LS.seeded, "1");
}

/* ---------------- toast ---------------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

/* ---------------- navigation ---------------- */
function showView(name) {
  $$(".view").forEach(v => v.classList.toggle("is-active", v.id === "view-" + name));
  $$("[data-nav]").forEach(b => { if (b.classList.contains("nav-btn")) b.classList.toggle("is-active", b.dataset.nav === name); });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.addEventListener("click", e => {
  const nav = e.target.closest("[data-nav]");
  if (nav) showView(nav.dataset.nav);
});

/* ---------------- theme ---------------- */
$("#themeToggle")?.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("dresslyn.theme.v1", next); } catch {}
});

/* ---------------- item visuals: original flat-lay illustrations ---------------- */
function shade(hex, amt) {
  const n = parseInt((hex || "#64748b").slice(1), 16);
  const f = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function flatLay(item) {
  const hex = /^#[0-9a-f]{6}$/i.test(item.colorHex || "") ? item.colorHex : "#64748b";
  const dark = shade(hex, -42), light = shade(hex, 34), line = shade(hex, -70);
  const belt = item.type === "accessory" && /belt/i.test(item.name || "");
  const shapes = {
    top: `<path d="M38 22 L22 30 L14 46 L26 52 L26 82 L74 82 L74 52 L86 46 L78 30 L62 22 C58 29 42 29 38 22Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M38 22 C42 29 58 29 62 22 C58 34 42 34 38 22Z" fill="${dark}"/>
      <path d="M50 34 V82" stroke="${dark}" stroke-width="2"/><circle cx="50" cy="42" r="1.8" fill="${light}"/><circle cx="50" cy="52" r="1.8" fill="${light}"/><circle cx="50" cy="62" r="1.8" fill="${light}"/>
      <path d="M26 76 H74" stroke="${dark}" stroke-width="2"/>`,
    bottom: `<path d="M32 16 H68 L72 84 H57 L50 44 L43 84 H28Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M32 16 H68 L69 27 H31Z" fill="${dark}"/><rect x="46" y="18.5" width="8" height="6" rx="1.5" fill="none" stroke="${light}" stroke-width="2"/>
      <path d="M36 32 L43 40 M64 32 L57 40" stroke="${dark}" stroke-width="2" stroke-linecap="round"/>
      <path d="M28 78 H43 M57 78 H72" stroke="${dark}" stroke-width="2"/>`,
    shoes: `<path d="M14 66 C26 66 34 60 44 50 L52 42 C58 50 66 54 82 56 C87 57 88 60 88 66 L88 72 L14 72Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 72 H90 V79 H12Z" fill="${dark}"/>
      <path d="M48 50 L58 56 M54 45 L64 52" stroke="${light}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M14 66 C24 65 30 62 38 56" stroke="${dark}" stroke-width="2" fill="none"/>`,
    layer: `<path d="M38 16 L24 24 L16 48 L27 52 L27 84 L46 84 L46 30 L50 40 L54 30 L54 84 L73 84 L73 52 L84 48 L76 24 L62 16 L50 34Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M38 16 L50 34 L46 30 L46 84 M62 16 L50 34 L54 30 L54 84" fill="none" stroke="${dark}" stroke-width="2"/>
      <path d="M33 66 H42 M58 66 H67" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M27 78 H73" stroke="${dark}" stroke-width="2"/>`,
    dress: `<path d="M40 14 H60 L56 36 C66 50 72 66 74 84 L26 84 C28 66 34 50 44 36Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M44 36 C48 39 52 39 56 36 L58 44 C53 47 47 47 42 44Z" fill="${dark}"/>
      <path d="M40 14 C44 20 56 20 60 14" fill="none" stroke="${dark}" stroke-width="2"/>
      <path d="M34 84 C38 68 42 56 46 47 M66 84 C62 68 58 56 54 47" fill="none" stroke="${dark}" stroke-width="1.6" opacity=".7"/>`,
    accessory: belt
      ? `<path d="M10 44 C34 36 66 36 90 44 L90 58 C66 50 34 50 10 58Z" fill="${hex}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
         <rect x="42" y="39" width="16" height="24" rx="3" fill="none" stroke="${light}" stroke-width="3.4"/>
         <path d="M50 51 H58" stroke="${light}" stroke-width="3" stroke-linecap="round"/>
         <circle cx="24" cy="50" r="1.9" fill="${dark}"/><circle cx="32" cy="48.5" r="1.9" fill="${dark}"/><circle cx="70" cy="48.5" r="1.9" fill="${dark}"/><circle cx="78" cy="50" r="1.9" fill="${dark}"/>`
      : `<path d="M42 8 H58 L56 30 H44Z M44 70 H56 L58 92 H42Z" fill="${dark}"/>
         <circle cx="50" cy="50" r="21" fill="${hex}" stroke="${line}" stroke-width="2.4"/>
         <circle cx="50" cy="50" r="16.5" fill="${light}"/>
         <path d="M50 50 L50 40 M50 50 L58 54" stroke="${line}" stroke-width="2.6" stroke-linecap="round"/>
         <circle cx="50" cy="50" r="2.2" fill="${line}"/>
         <path d="M50 36.5 V39 M50 61 V63.5 M36.5 50 H39 M61 50 H63.5" stroke="${line}" stroke-width="2" stroke-linecap="round"/>`,
    other: `<rect x="26" y="24" width="48" height="54" rx="7" fill="${hex}" stroke="${line}" stroke-width="2"/>
      <path d="M38 24 C38 14 62 14 62 24" fill="none" stroke="${dark}" stroke-width="3"/>
      <path d="M26 42 H74" stroke="${dark}" stroke-width="2"/><circle cx="50" cy="58" r="4" fill="${light}"/>`,
  };
  const pattern = item.pattern || "solid";
  const overlay = pattern === "striped"
    ? `<defs><pattern id="p-${item.id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="3.4" height="9" fill="rgba(255,255,255,.35)"/></pattern></defs><rect x="8" y="6" width="84" height="88" fill="url(#p-${item.id})" opacity=".55" clip-path="url(#c-${item.id})"/>`
    : pattern === "checked"
    ? `<defs><pattern id="p-${item.id}" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="4" fill="rgba(255,255,255,.28)"/><rect width="4" height="13" fill="rgba(0,0,0,.16)"/></pattern></defs><rect x="8" y="6" width="84" height="88" fill="url(#p-${item.id})" opacity=".6" clip-path="url(#c-${item.id})"/>`
    : "";
  const shape = shapes[item.type] || shapes.other;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><g id="s-${item.id}">${shape}</g><clipPath id="c-${item.id}"><use href="#s-${item.id}"/></clipPath></defs><ellipse class="flat-shadow" cx="50" cy="90" rx="34" ry="5"/><use href="#s-${item.id}"/>${overlay}</svg>`;
}
function visualHTML(item) {
  if (item.image) return `<div class="item-visual"><img src="${item.image}" alt="${escapeHTML(item.name)}" loading="lazy" decoding="async"></div>`;
  return `<div class="item-visual pattern-${item.pattern || "solid"}">${flatLay(item)}</div>`;
}
function escapeHTML(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* ---------------- wardrobe rendering ---------------- */
let filter = "all";
function lastWorn(item) { return item.wears?.length ? item.wears[item.wears.length - 1] : null; }
function wornDaysAgo(item) {
  const lw = lastWorn(item); if (!lw) return Infinity;
  return Math.floor((Date.parse(todayISO()) - Date.parse(lw)) / 86400000);
}
function renderWardrobe() {
  const q = $("#searchInput").value.trim().toLowerCase();
  const grid = $("#wardrobeGrid");
  const list = items.filter(it =>
    (filter === "all" || (filter === "favourite" ? it.favourite : it.type === filter)) &&
    (!q || (it.name + " " + it.color).toLowerCase().includes(q)));
  grid.innerHTML = list.map(it => `
    <article class="item-card">
      ${visualHTML(it)}
      <h3>${escapeHTML(it.name)}</h3>
      <p class="item-meta">${TYPE_LABEL[it.type] || it.type} · ${escapeHTML(it.color)} · ${escapeHTML(it.pattern)}<br>
      ${lastWorn(it) ? (wornDaysAgo(it) === 0 ? "Worn today" : `Last worn ${wornDaysAgo(it)}d ago`) : "Not worn yet"}</p>
      <div class="tag-row">
        ${(it.occasions || []).map(o => `<span class="tag">${o}</span>`).join("")}
        ${it.demo ? '<span class="tag demo">demo</span>' : ""}
      </div>
      <div class="item-actions">
        <button class="icon-btn ${it.favourite ? "fav-on" : ""}" data-act="fav" data-id="${it.id}" title="Favourite">${it.favourite ? "★ Favourite" : "☆ Favourite"}</button>
        <button class="icon-btn" data-act="worn" data-id="${it.id}">Worn today</button>
        <button class="icon-btn" data-act="edit" data-id="${it.id}">Edit</button>
        <button class="icon-btn" data-act="del" data-id="${it.id}">Delete</button>
      </div>
    </article>`).join("");
  $("#wardrobeEmpty").hidden = items.length > 0;
  grid.hidden = items.length === 0;
  const demoCount = items.filter(i => i.demo).length;
  $("#wardrobeStats").textContent = items.length
    ? `${items.length} pieces${demoCount ? ` (${demoCount} demo)` : ""} · stored only on this device`
    : "Stored only on this device.";
  $("#demoBanner").hidden = demoCount === 0;
}
$("#searchInput").addEventListener("input", renderWardrobe);
$("#filterRow").addEventListener("click", e => {
  const chip = e.target.closest("[data-filter]"); if (!chip) return;
  filter = chip.dataset.filter;
  $$("#filterRow .chip").forEach(c => c.classList.toggle("is-active", c === chip));
  renderWardrobe();
});
$("#wardrobeGrid").addEventListener("click", e => {
  const btn = e.target.closest("[data-act]"); if (!btn) return;
  const item = items.find(i => i.id === btn.dataset.id); if (!item) return;
  if (btn.dataset.act === "fav") { item.favourite = !item.favourite; }
  if (btn.dataset.act === "worn") { logWorn([item.id]); toast(`${item.name} logged as worn today.`); }
  if (btn.dataset.act === "del") {
    if (!confirm(`Delete “${item.name}” from your wardrobe?`)) return;
    items = items.filter(i => i.id !== item.id); toast("Piece deleted.");
  }
  if (btn.dataset.act === "edit") { fillForm(item); showView("add"); return; }
  save(LS.items, items); renderWardrobe();
});
function logWorn(ids) {
  const t = todayISO();
  ids.forEach(id => { const it = items.find(i => i.id === id); if (it && !it.wears.includes(t)) it.wears.push(t); });
  save(LS.items, items);
}
$("#clearDemoBtn").addEventListener("click", () => {
  items = items.filter(i => !i.demo); save(LS.items, items); renderWardrobe();
  toast("Demo pieces cleared. Your wardrobe is all yours now.");
});
function restoreDemo() {
  const have = new Set(items.filter(i => i.demo).map(i => i.name));
  const add = demoItems().filter(styleFits).filter(i => !have.has(i.name));
  if (!add.length) { toast("Demo wardrobe is already loaded."); return; }
  items = [...items, ...add]; save(LS.items, items); renderWardrobe();
  toast(`Demo restored — ${add.length} sample pieces added.`);
}
$("#loadDemoBtn").addEventListener("click", restoreDemo);
$("#restoreDemoBtn").addEventListener("click", restoreDemo);

/* ---------------- add / edit form ---------------- */
function chipValues(containerId) { return $$(`#${containerId} .chip.is-active`).map(c => c.dataset.val); }
function setChips(containerId, values) {
  $$(`#${containerId} .chip`).forEach(c => c.classList.toggle("is-active", values.includes(c.dataset.val)));
}
["itemOccasions", "itemSeasons"].forEach(id => $("#" + id).addEventListener("click", e => {
  const chip = e.target.closest(".chip"); if (chip) chip.classList.toggle("is-active");
}));
$("#itemFormality").addEventListener("input", e => $("#formalityVal").textContent = FORMALITY_LABEL[e.target.value]);

function resetForm() {
  $("#itemForm").reset(); $("#itemId").value = ""; pendingPhoto = "";
  $("#photoPreview").innerHTML = "<span>No photo yet</span>";
  $("#addTitle").textContent = "Add to wardrobe"; $("#saveItemBtn").textContent = "Save piece";
  $("#cancelEditBtn").hidden = true; $("#autoTagNote").textContent = "";
  setChips("itemOccasions", []); setChips("itemSeasons", ["all"]);
  $("#formalityVal").textContent = FORMALITY_LABEL[3];
}
function fillForm(item) {
  resetForm();
  $("#itemId").value = item.id; $("#itemName").value = item.name; $("#itemType").value = item.type;
  $("#itemColor").value = item.color; $("#itemColorHex").value = item.colorHex || "#334155";
  $("#itemPattern").value = item.pattern || "solid"; $("#itemFormality").value = item.formality || 3;
  $("#formalityVal").textContent = FORMALITY_LABEL[item.formality || 3];
  $("#itemFavourite").checked = !!item.favourite;
  setChips("itemOccasions", item.occasions || []); setChips("itemSeasons", item.seasons?.length ? item.seasons : ["all"]);
  pendingPhoto = item.image || "";
  if (pendingPhoto) $("#photoPreview").innerHTML = `<img src="${pendingPhoto}" alt="">`;
  $("#addTitle").textContent = "Edit piece"; $("#saveItemBtn").textContent = "Save changes";
  $("#cancelEditBtn").hidden = false;
}
$("#cancelEditBtn").addEventListener("click", () => { resetForm(); showView("wardrobe"); });

$("#photoInput").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  pendingPhoto = await downscaleImage(file, 800);
  $("#photoPreview").innerHTML = `<img src="${pendingPhoto}" alt="">`;
  $("#autoTagNote").textContent = ai?.key || ai?.preset === "ollama" || ai?.preset === "lmstudio"
    ? "Photo ready. Tap “Auto-tag with my AI” or fill the fields yourself."
    : "Photo ready. Connect an AI in the AI Hub for auto-tagging, or fill the fields yourself.";
});
function downscaleImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

$("#itemForm").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("#itemId").value || uid();
  const existing = items.find(i => i.id === id);
  const item = {
    id, name: $("#itemName").value.trim(), type: $("#itemType").value,
    color: $("#itemColor").value.trim().toLowerCase(), colorHex: $("#itemColorHex").value,
    pattern: $("#itemPattern").value, formality: Number($("#itemFormality").value),
    favourite: $("#itemFavourite").checked,
    occasions: chipValues("itemOccasions"), seasons: chipValues("itemSeasons"),
    image: pendingPhoto, demo: false, wears: existing?.wears || [],
  };
  if (existing) items = items.map(i => i.id === id ? item : i); else items.unshift(item);
  try { save(LS.items, items); }
  catch { toast("Storage is full on this device — export a backup and remove some photos."); return; }
  toast(existing ? "Piece updated." : `${item.name} added to your wardrobe.`);
  resetForm(); renderWardrobe(); showView("wardrobe");
});

/* ---------------- export / import ---------------- */
$("#exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), items, outfits: savedOutfits }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "dresslyn-backup.json"; a.click();
  URL.revokeObjectURL(a.href); toast("Backup exported.");
});
$("#importInput").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.items)) throw new Error("bad file");
    items = data.items.map(it => ({ wears: [], occasions: [], seasons: ["all"], pattern: "solid", formality: 3, ...it, id: it.id || uid() }));
    savedOutfits = Array.isArray(data.outfits) ? data.outfits : [];
    save(LS.items, items); save(LS.outfits, savedOutfits);
    renderWardrobe(); renderSavedOutfits(); toast(`Imported ${items.length} pieces.`);
  } catch { toast("That file doesn't look like a Dresslyn backup."); }
  e.target.value = "";
});

/* ---------------- weather ---------------- */
$("#weatherBtn").addEventListener("click", async () => {
  const city = $("#cityInput").value.trim();
  if (!city) { toast("Type a city first."); return; }
  $("#weatherNote").textContent = "Fetching weather…";
  try {
    const geo = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)).json();
    const place = geo.results?.[0]; if (!place) throw new Error("not found");
    const wx = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`)).json();
    const temp = Math.round(wx.current.temperature_2m), code = wx.current.weather_code;
    $("#tempInput").value = temp;
    $("#conditionInput").value = (code >= 51 && code <= 82) || code >= 95 ? "rain" : temp <= 14 ? "cold" : temp >= 36 ? "hot" : code >= 2 ? "cloudy" : "clear";
    $("#weatherNote").textContent = `${place.name}${place.country ? ", " + place.country : ""}: ${temp}°C right now.`;
  } catch { $("#weatherNote").textContent = "Couldn't fetch that city — set temperature and condition manually."; }
});
const weather = () => ({ temp: Number($("#tempInput").value || 28), condition: $("#conditionInput").value });

/* ---------------- rules matching ---------------- */
const NEUTRALS = ["white", "black", "grey", "gray", "charcoal", "beige", "cream", "navy", "brown", "tan", "silver", "olive", "khaki"];
const PAIRS = { navy: ["white", "beige", "tan", "grey", "maroon"], maroon: ["beige", "navy", "black", "cream"],
  olive: ["beige", "white", "brown", "black"], camel: ["navy", "white", "black", "maroon"],
  indigo: ["white", "olive", "maroon", "beige", "black"], blue: ["white", "beige", "tan", "grey"] };
function colourScore(a, b) {
  if (!a || !b) return 0;
  if (a === b) return a === "black" ? 2 : -3; // same colour top+bottom usually clashes, black-on-black works
  if ((PAIRS[a] || []).includes(b) || (PAIRS[b] || []).includes(a)) return 5;
  if (NEUTRALS.includes(a) || NEUTRALS.includes(b)) return 3;
  return -2;
}
function itemScore(item, occ, wx) {
  let s = Math.random() * 2.4; // shuffle variety
  if ((item.occasions || []).includes(occ)) s += 6;
  s -= Math.abs((item.formality || 3) - OCCASION_FORMALITY[occ]) * 1.6;
  const seasons = item.seasons || ["all"];
  if (wx.temp >= 30 && seasons.includes("winter")) s -= 8;
  if (wx.temp <= 16 && seasons.includes("summer")) s -= 8;
  if (wx.condition === "rain" && seasons.includes("rainy")) s += 3;
  if (item.favourite) s += 1.5;
  const ago = wornDaysAgo(item);
  if (ago === 0) s -= 9; else if (ago === 1) s -= 6; else if (ago === 2) s -= 3; else if (ago > 14) s += 1;
  if (item.demo) s -= 0.4; // gently prefer real pieces
  return s;
}
function pickBest(type, occ, wx, chosen) {
  const pool = items.filter(i => i.type === type && styleFits(i));
  if (!pool.length) return null;
  return pool.map(it => {
    let s = itemScore(it, occ, wx);
    chosen.forEach(c => { if (c.type === "top" || c.type === "bottom" || c.type === "layer") s += colourScore(it.color, c.color); });
    return { it, s };
  }).sort((a, b) => b.s - a.s)[0].it;
}
function rulesOutfit(occ, wx) {
  const chosen = [];
  const dress = occ !== "office" ? pickBest("dress", occ, wx, chosen) : null;
  if (dress && Math.random() < 0.5) chosen.push(dress);
  else {
    const top = pickBest("top", occ, wx, chosen); if (top) chosen.push(top);
    const bottom = pickBest("bottom", occ, wx, chosen); if (bottom) chosen.push(bottom);
  }
  const shoes = pickBest("shoes", occ, wx, chosen); if (shoes) chosen.push(shoes);
  if (wx.temp <= 20 || wx.condition === "rain" || wx.condition === "cold") {
    const layer = pickBest("layer", occ, wx, chosen); if (layer) chosen.push(layer);
  }
  const acc = pickBest("accessory", occ, wx, chosen); if (acc && Math.random() < 0.75) chosen.push(acc);
  const names = chosen.map(c => c.name);
  const why = chosen.length
    ? `Built for ${occ} at ${wx.temp}°C (${wx.condition}). ${names[0]} leads, ` +
      `${chosen.slice(1).map(c => c.name).join(" and ") || "kept simple"} keep the colours in balance` +
      `${chosen.some(c => wornDaysAgo(c) <= 1) ? " — note: one piece was worn very recently, shuffle for a fresher combo" : ", and nothing here was worn in the last two days"}.`
    : "Your wardrobe needs at least a top, bottom and shoes to build an outfit.";
  return { itemIds: chosen.map(c => c.id), why, source: "rules" };
}

/* ---------------- outfit rendering ---------------- */
function missingSlotsHTML(picks) {
  const has = t => picks.some(p => p.type === t);
  const missing = [];
  if (!has("dress")) { if (!has("top")) missing.push("a top (shirt/tee)"); if (!has("bottom")) missing.push("a bottom (pants/jeans/skirt)"); }
  if (!has("shoes")) missing.push("shoes");
  if (!missing.length) return "";
  return `<p class="why"><strong>Incomplete look:</strong> your wardrobe has no ${missing.join(" or ")} yet, so matching could only pick what exists. Add each piece separately in the Add tab — one photo = one piece, and set its Type correctly (a full-set photo counts as just one piece).</p>`;
}
function renderOutfit(outfit, occ, wx) {
  currentOutfit = outfit;
  const picks = outfit.itemIds.map(id => items.find(i => i.id === id)).filter(Boolean);
  $("#outfitResult").innerHTML = `
    <div class="outfit-card">
      <div class="outfit-head">
        <h2>${occ[0].toUpperCase() + occ.slice(1)} look · ${wx.temp}°C</h2>
        <span class="source-tag ${outfit.source === "ai" ? "ai" : ""}">${outfit.source === "ai" ? "Matched by your AI" : "Built-in matching"}</span>
      </div>
      <div class="outfit-items">
        ${picks.map(it => `<div class="outfit-item"><span class="slot">${TYPE_LABEL[it.type] || it.type}</span>
          ${visualHTML(it)}<h3>${escapeHTML(it.name)}</h3><p>${escapeHTML(it.color)} · ${escapeHTML(it.pattern)}</p></div>`).join("")}
      </div>
      <p class="why">${escapeHTML(outfit.why)}</p>
      ${missingSlotsHTML(picks)}
      <div class="outfit-actions">
        <button class="btn btn-ai" id="wearOutfitBtn">Wear this today</button>
        <button class="btn btn-ghost" id="shuffleBtn">Shuffle</button>
        <button class="btn btn-ghost" id="saveOutfitBtn">Save outfit</button>
      </div>
    </div>`;
  $("#wearOutfitBtn").addEventListener("click", () => { logWorn(outfit.itemIds); renderWardrobe(); toast("Logged. Looking sharp — have a great day."); });
  $("#shuffleBtn").addEventListener("click", () => { shuffleSeed++; renderOutfit(rulesOutfit(occ, wx), occ, wx); });
  $("#saveOutfitBtn").addEventListener("click", () => {
    savedOutfits.unshift({ id: uid(), occasion: occ, itemIds: outfit.itemIds, why: outfit.why, savedAt: todayISO() });
    save(LS.outfits, savedOutfits); renderSavedOutfits(); toast("Outfit saved.");
  });
  $("#outfitResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function renderSavedOutfits() {
  $("#savedOutfitsPanel").hidden = savedOutfits.length === 0;
  $("#savedOutfits").innerHTML = savedOutfits.map(o => {
    const names = o.itemIds.map(id => items.find(i => i.id === id)?.name).filter(Boolean).join(" · ");
    return `<div class="saved-outfit"><div><strong>${o.occasion}</strong> <span class="note">${o.savedAt}</span><p>${escapeHTML(names)}</p></div>
      <div><button class="icon-btn" data-wear-saved="${o.id}">Wear today</button>
      <button class="icon-btn" data-del-saved="${o.id}">Delete</button></div></div>`;
  }).join("");
}
$("#savedOutfits").addEventListener("click", e => {
  const wear = e.target.closest("[data-wear-saved]"), del = e.target.closest("[data-del-saved]");
  if (wear) { const o = savedOutfits.find(x => x.id === wear.dataset.wearSaved); logWorn(o.itemIds); renderWardrobe(); toast("Saved outfit logged as worn today."); }
  if (del) { savedOutfits = savedOutfits.filter(x => x.id !== del.dataset.delSaved); save(LS.outfits, savedOutfits); renderSavedOutfits(); }
});
$("#occasionRow").addEventListener("click", e => {
  const chip = e.target.closest("[data-occasion]"); if (!chip) return;
  occasion = chip.dataset.occasion;
  $$("#occasionRow .chip").forEach(c => c.classList.toggle("is-active", c === chip));
});
$("#generateBtn").addEventListener("click", () => {
  if (items.length < 3) { toast("Add a few pieces first — or load the demo wardrobe."); showView("wardrobe"); return; }
  renderOutfit(rulesOutfit(occasion, weather()), occasion, weather());
});

/* ---------------- AI layer ---------------- */
const PRESETS = {
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", vision: "openrouter/free", text: "openrouter/free" },
  openai: { baseUrl: "https://api.openai.com/v1", vision: "gpt-4o-mini", text: "gpt-4o-mini" },
  gemini: { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", vision: "gemini-2.5-flash", text: "gemini-2.5-flash" },
  groq: { baseUrl: "https://api.groq.com/openai/v1", vision: "meta-llama/llama-4-scout-17b-16e-instruct", text: "llama-3.3-70b-versatile" },
  deepseek: { baseUrl: "https://api.deepseek.com/v1", vision: "deepseek-chat", text: "deepseek-chat" },
  ollama: { baseUrl: "http://localhost:11434/v1", vision: "llava", text: "llama3.1" },
  lmstudio: { baseUrl: "http://localhost:1234/v1", vision: "local-model", text: "local-model" },
  custom: { baseUrl: "", vision: "", text: "" },
};
function aiConnected() { return !!(ai && ai.baseUrl && (ai.key || ai.preset === "ollama" || ai.preset === "lmstudio")); }
function renderAiStatus() {
  const on = aiConnected();
  $("#aiStatus").classList.toggle("on", on);
  $("#aiStatusText").textContent = on ? `AI connected · ${ai.preset}` : "No AI connected";
  if (ai) {
    $("#aiPreset").value = ai.preset; $("#aiBaseUrl").value = ai.baseUrl || "";
    $("#aiKey").value = ai.key || ""; $("#aiVisionModel").value = ai.visionModel || "";
    $("#aiTextModel").value = ai.textModel || "";
  }
  $("#localAiHint").hidden = !["ollama", "lmstudio"].includes($("#aiPreset").value);
}
$("#aiPreset").addEventListener("change", e => {
  const p = PRESETS[e.target.value];
  $("#aiBaseUrl").value = p.baseUrl; $("#aiVisionModel").value = p.vision; $("#aiTextModel").value = p.text;
  $("#localAiHint").hidden = !["ollama", "lmstudio"].includes(e.target.value);
});
$("#aiForm").addEventListener("submit", e => {
  e.preventDefault();
  ai = { preset: $("#aiPreset").value, baseUrl: $("#aiBaseUrl").value.trim().replace(/\/$/, ""),
    key: $("#aiKey").value.trim(), visionModel: $("#aiVisionModel").value.trim(), textModel: $("#aiTextModel").value.trim() };
  save(LS.ai, ai); renderAiStatus();
  $("#aiNote").textContent = "Saved on this device only. Tap “Test connection” to verify.";
  toast("AI connection saved on this device.");
});
$("#disconnectAiBtn").addEventListener("click", () => {
  ai = null; localStorage.removeItem(LS.ai); $("#aiKey").value = ""; renderAiStatus();
  $("#aiNote").textContent = "Disconnected. Your key was wiped from this device.";
  toast("AI disconnected and key wiped.");
});
async function aiChat(messages, { vision = false } = {}) {
  if (!aiConnected()) throw new Error("No AI connected yet — open the AI Hub.");
  const model = vision ? ai.visionModel : ai.textModel;
  if (!model) throw new Error("Set a model name in the AI Hub first.");
  const res = await fetch(`${ai.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(ai.key ? { Authorization: `Bearer ${ai.key}` } : {}) },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(res.status === 429 ? "Your AI's free limit is used up for now." :
      `AI request failed (${res.status}). ${body.slice(0, 140)}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("The AI returned an empty answer.");
  return text;
}
function parseJSON(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("The AI didn't return readable data.");
  return JSON.parse(match[0]);
}
$("#testAiBtn").addEventListener("click", async () => {
  $("#aiNote").textContent = "Testing…";
  try {
    const reply = await aiChat([{ role: "user", content: "Reply with exactly: OK" }]);
    $("#aiNote").textContent = `Connected. Your AI replied: “${reply.trim().slice(0, 60)}”`;
  } catch (err) { $("#aiNote").textContent = err.message + " Check base URL, key and model names."; }
});

/* OpenRouter one-click OAuth (PKCE) */
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
$("#openrouterBtn").addEventListener("click", async () => {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  sessionStorage.setItem("dresslyn.pkce", verifier);
  const callback = location.origin + location.pathname;
  location.href = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callback)}&code_challenge=${challenge}&code_challenge_method=S256`;
});
async function handleOAuthReturn() {
  const code = new URLSearchParams(location.search).get("code");
  if (!code) return;
  const verifier = sessionStorage.getItem("dresslyn.pkce");
  history.replaceState({}, "", location.pathname);
  if (!verifier) { toast("OpenRouter sign-in couldn't be verified. Try connecting again."); return; }
  sessionStorage.removeItem("dresslyn.pkce");
  try {
    const res = await fetch("https://openrouter.ai/api/v1/auth/keys", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: "S256" }),
    });
    if (!res.ok) throw new Error("exchange failed");
    const { key } = await res.json();
    ai = { preset: "openrouter", baseUrl: PRESETS.openrouter.baseUrl, key,
      visionModel: PRESETS.openrouter.vision, textModel: PRESETS.openrouter.text };
    save(LS.ai, ai); renderAiStatus(); showView("ai");
    $("#aiNote").textContent = "Connected with OpenRouter. Your key lives only on this device.";
    toast("AI connected. Ask your stylist for today's outfit.");
  } catch { toast("OpenRouter connect didn't finish. You can paste a key manually below."); showView("ai"); }
}

/* AI auto-tag */
$("#autoTagBtn").addEventListener("click", async () => {
  if (!pendingPhoto) { toast("Choose a photo first."); return; }
  if (!aiConnected()) { toast("Connect an AI in the AI Hub first."); showView("ai"); return; }
  $("#autoTagNote").textContent = "Your AI is looking at the photo…";
  try {
    const text = await aiChat([{ role: "user", content: [
      { type: "text", text: `Tag this clothing item. Reply with ONLY JSON: {"name":"short name","type":"top|bottom|shoes|layer|dress|accessory|other","color":"main colour, one or two words, lowercase","colorHex":"#rrggbb","pattern":"solid|striped|checked|printed|floral|textured|other","occasions":["office","casual","date","travel","party"],"seasons":["summer","winter","rainy","all"],"formality":1-5}` },
      { type: "image_url", image_url: { url: pendingPhoto } },
    ] }], { vision: true });
    const tags = parseJSON(text);
    if (tags.name) $("#itemName").value = tags.name;
    if (TYPE_LABEL[tags.type]) $("#itemType").value = tags.type;
    if (tags.color) $("#itemColor").value = tags.color;
    if (/^#[0-9a-f]{6}$/i.test(tags.colorHex || "")) $("#itemColorHex").value = tags.colorHex;
    if (tags.pattern) $("#itemPattern").value = tags.pattern;
    if (tags.formality) { $("#itemFormality").value = tags.formality; $("#formalityVal").textContent = FORMALITY_LABEL[tags.formality]; }
    setChips("itemOccasions", tags.occasions || []); setChips("itemSeasons", tags.seasons?.length ? tags.seasons : ["all"]);
    $("#autoTagNote").textContent = "Tagged by your AI — check the fields and save.";
  } catch (err) { $("#autoTagNote").textContent = err.message + " Fill the fields manually instead."; }
});

/* AI outfit + stylist chat */
function wardrobeContext() {
  return items.filter(styleFits).map(i => ({ id: i.id, name: i.name, type: i.type, color: i.color, pattern: i.pattern,
    occasions: i.occasions, seasons: i.seasons, formality: i.formality, favourite: i.favourite,
    lastWornDaysAgo: wornDaysAgo(i) === Infinity ? null : wornDaysAgo(i) }));
}
$("#aiGenerateBtn").addEventListener("click", async () => {
  if (items.length < 3) { toast("Add a few pieces first — or load the demo wardrobe."); showView("wardrobe"); return; }
  if (!aiConnected()) { toast("Connect your AI first — it takes one tap."); showView("ai"); return; }
  const wx = weather();
  $("#outfitResult").innerHTML = `<div class="panel center"><p>Your AI stylist is looking through your wardrobe…</p></div>`;
  try {
    const text = await aiChat([
      { role: "system", content: `The user wears ${stylePref === "men" ? "menswear" : stylePref === "women" ? "womenswear" : "menswear and womenswear"}. You are a sharp personal stylist. Pick one outfit ONLY from the wardrobe items given, by id. Respect occasion, weather, colour harmony, and avoid items worn in the last 2 days unless nothing else fits. Reply with ONLY JSON.` },
      { role: "user", content: `Occasion: ${occasion}. Weather: ${wx.temp}°C, ${wx.condition}. Wardrobe: ${JSON.stringify(wardrobeContext())}\nReply JSON: {"itemIds":["id",...],"why":"2-3 sentences explaining the match"}` },
    ]);
    const parsed = parseJSON(text);
    const ids = (parsed.itemIds || []).filter(id => items.some(i => i.id === id));
    if (ids.length < 2) throw new Error("AI picked pieces that aren't in your wardrobe.");
    renderOutfit({ itemIds: ids, why: parsed.why || "Matched by your AI stylist.", source: "ai" }, occasion, wx);
  } catch (err) {
    toast(err.message + " Using built-in matching instead.");
    renderOutfit(rulesOutfit(occasion, wx), occasion, wx);
  }
});
$("#chatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#chatInput").value.trim(); if (!msg) return;
  $("#chatInput").value = "";
  const log = $("#chatLog");
  log.insertAdjacentHTML("beforeend", `<div class="bubble user">${escapeHTML(msg)}</div>`);
  if (!aiConnected()) {
    log.insertAdjacentHTML("beforeend", `<div class="bubble err">Connect an AI in the AI Hub and I'll style from your actual wardrobe.</div>`);
    return;
  }
  const wx = weather();
  const pending = document.createElement("div");
  pending.className = "bubble ai"; pending.textContent = "Thinking…"; log.appendChild(pending);
  try {
    const reply = await aiChat([
      { role: "system", content: `The user wears ${stylePref === "men" ? "menswear" : stylePref === "women" ? "womenswear" : "menswear and womenswear"}. You are the user's personal stylist inside Dresslyn. Only suggest clothes from this wardrobe: ${JSON.stringify(wardrobeContext())}. Occasion: ${occasion}, weather ${wx.temp}°C ${wx.condition}. Be concise, specific, name the exact pieces.` },
      { role: "user", content: msg },
    ]);
    pending.textContent = reply.trim();
  } catch (err) { pending.className = "bubble err"; pending.textContent = err.message; }
  log.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

/* ---------------- style preference ---------------- */
document.querySelectorAll("[data-style]").forEach(b => {
  b.classList.toggle("is-active", b.dataset.style === stylePref);
  b.addEventListener("click", () => setStyle(b.dataset.style));
});
if (!stylePref) $("#styleOverlay").hidden = false;

/* ---------------- data wipe / install / boot ---------------- */
$("#clearAllBtn").addEventListener("click", () => {
  if (!confirm("Delete your wardrobe, saved outfits and AI key from this device? Export a backup first if you want to keep them.")) return;
  Object.values(LS).forEach(k => localStorage.removeItem(k));
  items = []; savedOutfits = []; ai = null;
  renderWardrobe(); renderSavedOutfits(); renderAiStatus(); $("#outfitResult").innerHTML = "";
  toast("All Dresslyn data wiped from this device.");
});
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; $("#installBtn").hidden = false; });
$("#installBtn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; $("#installBtn").hidden = true;
});
$("#todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
renderWardrobe(); renderSavedOutfits(); renderAiStatus(); handleOAuthReturn();
const startView = location.hash.replace("#", "");
if (["today", "wardrobe", "add", "ai"].includes(startView)) showView(startView);
if (new URLSearchParams(location.search).has("generate") && items.length >= 3) {
  renderOutfit(rulesOutfit(occasion, weather()), occasion, weather());
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
