// One visual control for the existing equipment filters. The native select
// remains the source of truth so search, muscle and exercise-type filters
// keep their existing behavior (including custom equipment names).
const ART = Object.freeze({
  "Dumbbells": "dumbbells", "Barbell": "barbell", "Cable": "cable",
  "Machine": "machine", "Bodyweight": "bodyweight", "Kettlebell": "kettlebell",
  "Resistance Band": "resistance-band", "EZ Bar": "ez-bar",
  "Battle Ropes": "battle-ropes", "Jump Rope": "jump-rope",
  "Landmine": "landmine", "Medicine Ball": "medicine-ball",
  "Smith Machine": "smith-machine", "Stability Ball": "stability-ball",
  "Weighted Bodyweight": "weighted-bodyweight", "Other": "other"
});
const ORDER = Object.keys(ART);
const controllers = new WeakMap();
let nextId = 0;
export function equipmentArtFor(value) {
  return Object.prototype.hasOwnProperty.call(ART, value) ? ART[value] : "other";
}
export function orderedEquipmentOptions(options) {
  const rank = value => ORDER.includes(value) ? ORDER.indexOf(value) : ORDER.length;
  return Array.from(options).filter(option => option.value && !option.disabled)
    .map(option => ({value: option.value, label: option.label || option.textContent || option.value}))
    .sort((a,b) => rank(a.value)-rank(b.value) || a.label.localeCompare(b.label));
}
export function setEquipmentSelection(select, value) {
  if (!Array.from(select.options).some(option => option.value === value && !option.disabled)) return false;
  if (select.value !== value) {
    select.value = value;
    select.dispatchEvent(new Event("change", {bubbles:true}));
  }
  return true;
}

const CSS = `
.equipment-visual-source[hidden],.equipment-visual-picker [hidden]{display:none!important}
.equipment-visual-picker{display:grid;gap:8px;grid-column:1/-1;width:100%;min-width:0;box-sizing:border-box}
.equipment-visual-picker .equipment-art-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.equipment-visual-picker .equipment-art-heading{font-size:.88rem;font-weight:750;color:var(--text,var(--heading));margin:0}
.equipment-visual-picker .equipment-art-actions{display:flex;gap:5px;align-items:center}
.equipment-visual-picker button.equipment-art-action{background:none;border:0;color:var(--accent-text,var(--accent));padding:6px 4px;font-size:.78rem;font-weight:700;min-height:34px;min-width:0;border-radius:8px;box-shadow:none;white-space:nowrap}
.equipment-visual-picker button.equipment-art-action:hover{background:var(--accent-soft,transparent)}
.equipment-visual-picker .equipment-art-rail{position:relative;display:flex;gap:8px;max-width:100%;min-width:0;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scrollbar-width:none;padding:2px 1px 5px;-webkit-overflow-scrolling:touch}
.equipment-visual-picker .equipment-art-rail::-webkit-scrollbar{display:none}
.equipment-visual-picker button.equipment-art-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;box-sizing:border-box;min-width:0;min-height:44px;padding:4px 3px 8px;border-radius:12px;border:0;background:transparent;color:var(--text,var(--heading));box-shadow:none;text-transform:none;letter-spacing:normal;white-space:normal;overflow:visible}
.equipment-visual-picker .equipment-art-rail .equipment-art-card{flex:0 0 clamp(83px,24%,108px);scroll-snap-align:start}
.equipment-visual-picker .equipment-art-disc{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:1;border-radius:50%;box-sizing:border-box;background:var(--surface-raised,var(--card,var(--surface)));border:1px solid var(--line,var(--border,rgba(128,128,128,.25)));flex:none;overflow:hidden}
.equipment-visual-picker .equipment-art-card img{display:block;width:82%;height:82%;max-width:100%;object-fit:contain;flex:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.12));pointer-events:none;background:none;border:0;border-radius:0}
.equipment-visual-picker .equipment-art-card span.equipment-art-name{display:block;color:inherit;font-size:.7rem;line-height:1.2;font-weight:650;text-align:center;overflow-wrap:anywhere}
.equipment-visual-picker .equipment-art-card[aria-pressed="true"]{background:transparent;color:var(--accent-text,var(--accent,#2786ff))}
.equipment-visual-picker .equipment-art-card[aria-pressed="true"] .equipment-art-disc{border-color:var(--accent,#2786ff);box-shadow:inset 0 0 0 1px var(--accent,#2786ff);background:var(--accent-soft,var(--surface-raised))}
.equipment-visual-picker .equipment-art-check{position:absolute;z-index:1;right:7px;top:7px;display:grid;place-items:center;border-radius:50%;width:17px;height:17px;font-weight:800;font-size:12px;line-height:1;background:var(--accent,#2786ff);color:#fff}
.equipment-visual-picker .equipment-art-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px;min-width:0}
.equipment-visual-picker .equipment-art-gallery .equipment-art-card{padding:5px 3px 8px;min-height:44px}
.equipment-visual-picker .equipment-art-gallery .equipment-art-disc{max-width:132px}
.equipment-visual-picker .equipment-art-gallery .equipment-art-name{font-size:.82rem}
.equipment-visual-picker .equipment-art-card:focus-visible,.equipment-visual-picker .equipment-art-action:focus-visible{outline:2px solid var(--accent,#2786ff);outline-offset:2px}
`;
function installStyles(doc) {
  if (doc.getElementById("equipment-visual-picker-styles")) return;
  const style = doc.createElement("style");
  style.id = "equipment-visual-picker-styles";
  style.textContent = CSS;
  doc.head.append(style);
}

export function syncEquipmentPicker(select) {
  controllers.get(select)?.sync();
}
export function mountEquipmentPicker(select) {
  if (!select || controllers.has(select)) return;
  const options = orderedEquipmentOptions(select.options);
  if (!options.length || !select.parentNode) return;
  const doc = select.ownerDocument;
  installStyles(doc);
  const host = doc.createElement("div");
  host.className = "equipment-visual-picker";
  host.setAttribute("role","group");
  host.setAttribute("aria-label","Filter equipment");
  const id = "equipment-art-gallery-" + (++nextId);
  host.innerHTML = `<div class="equipment-art-head"><p class="equipment-art-heading">Equipment</p><div class="equipment-art-actions"><button class="equipment-art-action" type="button" data-equipment-clear hidden>Clear</button><button class="equipment-art-action" type="button" data-equipment-expand aria-expanded="false" aria-controls="${id}">All equipment ›</button></div></div><div class="equipment-art-rail"></div><div class="equipment-art-gallery" id="${id}" hidden></div>`;
  const rail = host.querySelector(".equipment-art-rail");
  const gallery = host.querySelector(".equipment-art-gallery");
  const clear = host.querySelector("[data-equipment-clear]");
  const expand = host.querySelector("[data-equipment-expand]");
  const cards = [];
  const setExpanded = open => {
    rail.hidden = open;
    gallery.hidden = !open;
    expand.setAttribute("aria-expanded", String(open));
    expand.textContent = open ? "Show less" : "All equipment ›";
  };
  const revealSelected = () => {
    const card = cards.find(entry => entry.container === rail && entry.value === select.value)?.button;
    if (card && !rail.hidden) {
      const left = card.offsetLeft;
      if (left < rail.scrollLeft || left + card.offsetWidth > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = Math.max(0,left);
    } else if (!select.value) rail.scrollLeft = 0;
  };
  function sync() {
    const value = select.value;
    clear.hidden = !value;
    for (const {button,check,value:optionValue} of cards) {
      const selected = value === optionValue;
      button.setAttribute("aria-pressed", String(selected));
      check.hidden = !selected;
    }
  }
  function makeCard(option,container,index) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "equipment-art-card";
    button.setAttribute("aria-pressed","false");
    const img = doc.createElement("img");
    img.alt = "";
    img.width = img.height = 256;
    img.decoding = "async";
    img.loading = container === rail && index < 4 ? "eager" : "lazy";
    img.src = new URL("../../assets/equipment-art/"+equipmentArtFor(option.value)+"-v1.webp", import.meta.url).href;
    const label = doc.createElement("span");
    label.className = "equipment-art-name";
    label.textContent = option.label;
    const check = doc.createElement("span");
    check.className = "equipment-art-check";
    check.setAttribute("aria-hidden","true");
    check.textContent = "✓";
    check.hidden = true;
    const disc = doc.createElement("span");
    disc.className = "equipment-art-disc";
    disc.append(img);
    button.append(disc,label,check);
    button.addEventListener("click",() => {
      if (!setEquipmentSelection(select,option.value)) return;
      sync();
      if (container === gallery) {
        setExpanded(false);
        revealSelected();
        const corresponding = cards.find(entry => entry.container === rail && entry.value === option.value)?.button;
        corresponding?.focus({preventScroll:true});
      }
    });
    cards.push({button,check,value:option.value,container});
    container.append(button);
  }
  options.forEach((option,i) => makeCard(option,rail,i));
  options.forEach((option,i) => makeCard(option,gallery,i));
  expand.addEventListener("click",() => {
    setExpanded(gallery.hidden);
    if (!rail.hidden) revealSelected();
  });
  clear.addEventListener("click",() => {
    setEquipmentSelection(select,"");
    setExpanded(false);
    sync();
    revealSelected();
    expand.focus({preventScroll:true});
  });
  select.addEventListener("change",sync);
  select.after(host);
  select.classList.add("equipment-visual-source");
  select.hidden = true;
  controllers.set(select,{sync});
  sync();
  revealSelected();
}
