const form = document.querySelector("#letter");
const FIELDS = ["language","recipient","sender","contact","heading","subject","body"];
let version = 0;
const get = () => Object.fromEntries(FIELDS.map((n) => [n, form.elements[n].value]));
const today = (ka) => { const d = new Date().toLocaleDateString("en-GB"); return ka ? d.replaceAll("/", ".") : d; };
function text() {
  const s = get(), ka = s.language === "ka";
  const date = today(ka);
  return `${ka ? "ადრესატი" : "To"}: ${s.recipient}\n${ka ? "განმცხადებელი" : "From"}: ${s.sender}\n${ka ? "საკონტაქტო" : "Contact"}: ${s.contact}\n\n${s.heading || (ka ? "განცხადება" : "APPLICATION")}\n\n${s.subject}\n\n${s.body}\n\n${date}\n${ka ? "ხელმოწერა" : "Signature"}: ________`;
}
function render() {
  version++;
  const s = get(), ka = s.language === "ka", sheet = document.querySelector("#preview");
  const el = (tag, cls, value) => { const n = document.createElement(tag); n.className = cls; if (value !== undefined) n.textContent = value; return n; };
  const to = el("div", "to");
  to.append(el("p", "", s.recipient || (ka ? "[ადრესატი]" : "[Recipient]")), el("p", "", `${ka ? "განმცხადებელი" : "From"}: ${s.sender || "________"}`), el("p", "", `${ka ? "საკონტაქტო" : "Contact"}: ${s.contact || "________"}`));
  const foot = el("div", "foot");
  foot.append(el("span", "", today(ka)), el("span", "", `${ka ? "ხელმოწერა" : "Signature"}: ______________`));
  sheet.replaceChildren(to, el("h2", "", s.heading || (ka ? "გ ა ნ ც ხ ა დ ე ბ ა" : "A P P L I C A T I O N")), el("p", "subject", s.subject),
    ...s.body.split(/\n+/).filter((x) => x.trim()).map((x) => el("p", "para", x)), foot);
}
function download() {
  const s = get();
  if (!s.recipient.trim() || !s.body.trim()) return { ok: false, reason: "Recipient and text are required." };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain;charset=utf-8" }));
  a.download = "application.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return { ok: true, file: a.download };
}
export class App {
  static page = {
    getState: () => ({ ...get(), version }),
    fill(args) { for (const n of FIELDS) if (args[n] !== undefined) form.elements[n].value = String(args[n]).replace(/\\r?\\n|\\n/g, "\n"); render(); return App.page.getState(); },
    download,
    version: () => version,
  };
}
form.addEventListener("input", render);
form.addEventListener("submit", (e) => e.preventDefault());
document.querySelector("#download").addEventListener("click", () => { const r = download(); if (!r.ok) alert(r.reason); });
render();
