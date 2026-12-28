// Chat history, kept in this browser: new chat and past conversations in the header.
import { AssistantMount } from "./site.js";
const KEY = "tchmind-chats-v2";
const engine = AssistantMount.engine;
const $ = (s) => document.querySelector(s);
const box = $("#ns-msgs"), reset = $("#ns-newchat");
if (engine && box && reset) {
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const store = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); } catch {} };
  const messages = () => [...box.querySelectorAll(".ns-msg")].slice(1)
    .filter((m) => !/ns-turn-status|ns-consent|ns-linker/.test(m.className))
    .map((m) => ({ cls: m.className, text: m.innerText }));
  let id = Date.now(), timer;
  const save = () => {
    clearTimeout(timer);
    const list = messages();
    if (!list.some((m) => /user/.test(m.cls))) return;
    const title = list.find((m) => /user/.test(m.cls)).text.slice(0, 40);
    store([{ id, title, history: engine.history, messages: list }, ...load().filter((c) => c.id !== id)]);
  };
  const restore = (chat) => {
    id = chat.id;
    engine.history = chat.history;
    for (const m of chat.messages) {
      const d = document.createElement("div");
      d.className = m.cls; d.textContent = m.text; d.style.whiteSpace = "pre-wrap";
      box.append(d);
    }
    box.scrollTop = box.scrollHeight;
  };
  const fresh = () => { save(); reset.click(); id = Date.now(); };

  const button = (text, onClick) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.onclick = onClick; return b; };
  const bar = document.createElement("div"), panel = document.createElement("ul");
  bar.id = "chatbar"; panel.id = "history"; panel.hidden = true;
  const render = () => panel.replaceChildren(...load().map((c) => {
    const li = document.createElement("li");
    li.append(button(c.title, () => { panel.hidden = true; if (c.id !== id) { fresh(); restore(c); } }),
      button("🗑", () => { store(load().filter((x) => x.id !== c.id)); if (c.id === id) { reset.click(); id = Date.now(); } render(); }));
    return li;
  }));
  const add = button("", () => { panel.hidden = true; fresh(); });
  const past = button("", () => { save(); render(); panel.hidden = !panel.hidden; });
  const label = () => { const ka = document.documentElement.lang !== "en"; add.textContent = ka ? "+ ახალი ჩატი" : "+ New Chat"; past.textContent = ka ? "🕘 ისტორია" : "🕘 History"; };
  new MutationObserver(label).observe(document.documentElement, { attributeFilter: ["lang"] });
  label();
  bar.append(add, past);
  $("#agent-app").before(bar, panel);

  const last = load()[0];
  if (last) restore(last);
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(save, 600); }).observe(box, { childList: true, subtree: true, characterData: true });
  addEventListener("pagehide", save);
}
