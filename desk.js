// Saved letters, JSON import/export, print and copy.
import { App } from "./script.js";
const $ = (s) => document.querySelector(s);
const KEY = "tchmind-letters";
const note = (t) => ($("#note").textContent = t);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const store = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { note("ბრაუზერმა შენახვა ვერ შეძლო."); return false; } };
let current = null;
const button = (label, onClick) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = onClick; return b; };

const EMPTY = { recipient: "", sender: "", contact: "", heading: "", subject: "", body: "" };
const fields = () => { const { version, ...data } = App.page.getState(); return data; };
const record = () => ({ app: "tchmind", format: 1, savedAt: new Date().toISOString(), data: fields(), audit: JSON.parse($("#preview").dataset.review || "null") });
function download(item) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(item, null, 2)], { type: "application/json" }));
  a.download = `tchmind-${item.savedAt.slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function list() {
  const q = $("#search").value.trim().toLowerCase();
  const found = load().filter((l) => !q || `${Object.values(l.data).join(" ")} ${l.savedAt || ""} ${l.savedAt ? new Date(l.savedAt).toLocaleDateString("en-GB").replaceAll("/", ".") : ""}`.toLowerCase().includes(q));
  $("#saved").replaceChildren(...found.map((l) => {
    const li = document.createElement("li");
    li.append(
      button(`${l.data.subject || l.data.recipient || "—"} · ${(l.savedAt || "").slice(0, 10)}`, () => { save(); current = l.id; App.page.fill({ ...EMPTY, ...l.data }); $("#savedlg").close(); }),
      button("⬇", () => download({ app: "tchmind", format: 1, ...l })),
      button("🗑", () => { if (confirm("წაიშალოს? / Delete?")) { store(load().filter((x) => x.id !== l.id)); if (current === l.id) { current = null; seen = App.page.version(); } list(); } }),
    );
    return li;
  }));
}
let seen = App.page.version();
function save() {
  const item = record();
  if (!item.data.body.trim()) return;
  const all = load();
  current ??= all.find((x) => JSON.stringify(x.data) === JSON.stringify(item.data))?.id ?? Date.now();
  if (store([{ id: current, savedAt: item.savedAt, data: item.data, audit: item.audit }, ...all.filter((x) => x.id !== current)])) list();
}
// Every document is saved automatically a moment after it changes.
let timer;
setInterval(() => { if (App.page.version() !== seen) { seen = App.page.version(); clearTimeout(timer); timer = setTimeout(save, 1200); } }, 400);
addEventListener("pagehide", () => current && save());
$("#save").onclick = () => { save(); note("✓"); };
$("#search").oninput = list;
$("#newletter").onclick = () => { save(); current = null; App.page.fill(EMPTY); };
$("#templates").addEventListener("click", () => { save(); current = null; }, true);
$("#jsonsave").onclick = () => download(record());
$("#jsonload").onclick = () => $("#jsonfile").click();
$("#jsonfile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 100000) throw new Error("size");
    const data = JSON.parse(await file.text()).data;
    const clean = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, typeof data[k] === "string" ? data[k].slice(0, 4000) : ""]));
    if (!Object.values(clean).some(Boolean)) throw new Error("empty");
    save();
    current = null;
    App.page.fill({ ...clean, language: data.language === "en" ? "en" : "ka" });
    note("JSON ✓");
    $("#savedlg").close();
  } catch { note("JSON ფაილი ვერ წაიკითხა / Invalid JSON file"); }
};
list();

const gaps = () => !/\[[^\]]+\]/.test(Object.values(App.page.getState()).join(" ")) || confirm("ტექსტში შეუვსებელი [ველები] დარჩა. გავაგრძელოთ?");
$("#print").onclick = () => { if (gaps()) window.print(); };
$("#copy").onclick = () => navigator.clipboard.writeText($("#preview").innerText).then(() => note("დაკოპირდა ✓"), () => note("კოპირება ვერ მოხერხდა."));

$("#jsonexport").onclick = () => download(record());
