// Interface language switch (KA / EN) and ready-made templates.
import { App } from "./script.js";
import { TEMPLATES } from "./templates.js";
const $ = (s) => document.querySelector(s);
const T = {
  ka: { print: "🖨️ ბეჭდვა / PDF", copy: "📋 კოპირება", newchat: "💬 ახალი ჩატი", newletter: "📝 ახალი წერილი", save: "💾 შენახვა", windows: "ფანჯრები", saved: "შენახული", templates: "შაბლონები", download: "⬇ ჩამოტვირთვა",
    win: ["წერილი", "გადახედვა", "ასისტენტი", "📡 აგენტების დიალოგი"], labels: ["ენა", "ადრესატი", "განმცხადებელი", "საკონტაქტო", "სათაური (არასავალდებულო)", "თემა", "ტექსტი"],
    ask: "დაწერეთ, რა გჭირდებათ…", send: "გაგზავნა", greet: "მომწერეთ, ვის სწერთ და რატომ. წერილს აქვე შევადგენ." },
  en: { print: "🖨️ Print / Save PDF", copy: "📋 Copy", newchat: "💬 New chat", newletter: "📝 New letter", save: "💾 Save", windows: "Windows", saved: "Saved", templates: "Templates", download: "⬇ Download",
    win: ["Letter", "Preview", "Assistant", "📡 Agent Comms"], labels: ["Letter language", "Recipient", "Your name", "Contact", "Heading (optional)", "Subject", "Text"],
    ask: "Say what you need…", send: "Send", greet: "Tell me who you are writing to and why. I will draft the letter here." },
};
let lang = "ka";
try { lang = localStorage.getItem("tchmind-lang") === "en" ? "en" : "ka"; } catch {}
const set = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };

function chat() {
  const t = T[lang], input = $("#ns-input");
  if (input) input.placeholder = t.ask;
  set($("#ns-send") || $("#agent-app #ns-input ~ button"), t.send);
  set($("#ns-newchat"), t.newchat);
  const first = $("#ns-msgs .ns-msg.bot");
  if (first && Object.values(T).some((v) => v.greet === first.textContent || first.textContent.startsWith("Tell me who"))) set(first, t.greet);
}
function apply() {
  const t = T[lang];
  document.documentElement.lang = lang;
  for (const k of ["newletter", "save", "download", "print", "copy"]) set($("#" + k), t[k]);
  for (const k of ["saved", "templates"]) set($(`[data-h="${k}"]`), t[k]);
  document.querySelectorAll("#letter label").forEach((l, i) => (l.firstChild.textContent = t.labels[i]));
  $("#templates").replaceChildren(...TEMPLATES.map((x) => {
    const [name, recipient, heading, subject, body] = x[lang], b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      const s = App.page.getState();
      if (!s.body.trim() || confirm(lang === "ka" ? "ჩანაცვლდეს ტექსტი?" : "Replace the text?")) App.page.fill({ language: lang, recipient, heading, subject, body });
    };
    return b;
  }));
  document.querySelectorAll("#lang button").forEach((b) => b.classList.toggle("on", b.dataset.l === lang));
  chat();
}
document.querySelectorAll("#lang button").forEach((b) => (b.onclick = () => {
  lang = b.dataset.l;
  try { localStorage.setItem("tchmind-lang", lang); } catch {}
  App.page.fill({ language: lang });
  apply();
}));
new MutationObserver(chat).observe($("#agent-app"), { childList: true, subtree: true });
apply();
