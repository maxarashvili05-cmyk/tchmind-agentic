// Tabs, saved-letters dialog, API key shortcut and quick templates.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
function open(id) {
  $$(".pane").forEach((p) => (p.hidden = p.id !== id));
  $$("#tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === id)));
}
$$("#tabs button").forEach((b) => (b.onclick = () => open(b.dataset.tab)));
open("sheetwin");
$("#verify").addEventListener("click", () => open("auditpane"));
$("#open-saved").onclick = () => $("#savedlg").showModal();
$("#closedlg").onclick = () => $("#savedlg").close();
$("#open-keys").onclick = () => {
  const key = $("#ns-key");
  for (let n = key; n; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true;
  key?.scrollIntoView({ block: "center" });
  key?.focus();
};
$("#tplmenu").addEventListener("click", (e) => { if (e.target.closest("#templates button")) { $("#tplmenu").open = false; open("sheetwin"); } });
// Quick buttons above the chat mirror the template menu.
function quick() {
  $("#quick").replaceChildren(...$$("#templates button").map((source) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = source.textContent; b.onclick = () => { source.click(); open("sheetwin"); };
    return b;
  }));
}
new MutationObserver(quick).observe($("#templates"), { childList: true });
quick();
