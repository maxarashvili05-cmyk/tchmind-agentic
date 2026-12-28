// Agent Comms window, external agent, translation, BYOK detection and the document audit.
import { AssistantMount } from "./site.js";
import { App } from "./script.js";
import { TEMPLATES } from "./templates.js";
const $ = (s) => document.querySelector(s);
const engine = AssistantMount.engine;
const ka = () => document.documentElement.lang !== "en";
function bubble(who, text, cls = "") {
  const d = document.createElement("div"), b = document.createElement("b");
  d.className = "msg " + cls; b.textContent = who;
  d.style.whiteSpace = "pre-wrap";
  d.append(b, String(text).replace(/\*\*|^#{1,6}\s*|^---$/gm, "").slice(0, 6000));
  $("#comms").append(d);
  
}

// Real agent traffic from the runtime's trace, shown as readable text only.
function clean(value) {
  let v = value;
  if (typeof v === "string" && /^\s*[[{]/.test(v)) { try { v = JSON.parse(v); } catch { return ""; } }
  if (v && typeof v === "object") v = v.request ?? v.user_message?.text ?? v.text ?? v.result?.text ?? "";
  return String(v ?? "").replace(/.*Invalid .*component.*$/gm, "").replace(/\\n/g, "\n").trim();
}
engine?.trace.addEventListener("event", ({ detail: e }) => {
  if (!["agent", "tool", "remote_call"].includes(e.kind)) return;
  const name = String(e.agent || e.name || e.tool || e.network || "agent").replace("website_", "");
  const start = e.phase === "start";
  const text = start ? clean(e.requestPayload || e.input) : e.error ? clean(e.error) || "✗" : clean(e.resultPreview);
  bubble(`${start ? "→" : "←"} ${name}`, text || (start ? "…" : "✓"), e.kind.startsWith("remote") ? "peer" : "");
});
// Drop the runtime's widget validation notice from the chat.
new MutationObserver(() => document.querySelectorAll("#ns-msgs .ns-msg.bot").forEach((m) => {
  const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  for (let t; (t = walker.nextNode()); ) if (/Invalid .*component/.test(t.data)) t.data = t.data.replace(/.*Invalid .*component.*$/gm, "");
})).observe($("#ns-msgs"), { childList: true, subtree: true });

$("#usepartner").onclick = () => ($("#peer").value = "./partner/auditor");
$("#askpeer").onclick = async () => {
  const url = $("#peer").value.trim();
  if (!url || !engine?.top) return;
  const request = `${App.page.getState().subject || "academic leave"}: what is required?`;
  try {
    bubble("TchMind Broker → " + url, request, "peer");
    const session = await engine.resolveRemote(url, [], null, engine.top.manifest, engine.top.base);
    const { result } = await session.invoke({ user_message: { type: "HUMAN", text: request }, sly_data: {} });
    bubble("Partner agent", result.text, "peer");
  } catch (error) { bubble("⚠️", error.message); }
};

function ask(text) {
  const input = $("#ns-input"), send = $("#ns-send");
  if (!input || !send || send.disabled) return bubble("⚠️", ka() ? "ჩატი დაკავებულია ან გასაღები არ არის." : "The chat is busy or has no key.");
  input.value = text;
  send.click();
}
$("#translate").onclick = () => {
  const s = App.page.getState(), to = s.language === "ka" ? "en" : "ka";
  // An untouched template has a ready translation: no AI needed.
  const match = TEMPLATES.find((t) => t[s.language][4] === s.body && t[s.language][3] === s.subject && t[s.language][1] === s.recipient);
  if (match) {
    const [, recipient, heading, subject, body] = match[to];
    return App.page.fill({ language: to, recipient, heading, subject, body });
  }
  ask(to === "en" ? "Translate the whole letter into English." : "თარგმნე მთელი წერილი ქართულად.");
};

// Audit: completeness is checked in code, style and clarity by the independent auditor agent (a live model call).
const badge = $("#badge");
let checked = null, notes = "";
const show = (state, text) => { badge.className = state; badge.textContent = text; badge.title = ka() ? "AI შემოწმება, არა იურიდიული დასკვნა" : "AI review, not legal advice"; };
const link = (state, text) => { $("#link").className = state; $("#link").textContent = text; };
const stale = () => { if (checked !== null && checked !== App.page.version()) { checked = null; show("", ""); $("#report").textContent = ""; delete $("#preview").dataset.review; $("#fix").hidden = true; } };
document.querySelector("#letter").addEventListener("input", stale);
setInterval(stale, 1000);
const REQUIRED = { recipient: ["ადრესატი", "addressee"], sender: ["გამომგზავნი", "sender"], contact: ["საკონტაქტო", "contact"], subject: ["თემა", "subject"], body: ["ტექსტი", "body"] };
$("#verify").onclick = async () => {
  const s = App.page.getState(), version = s.version;
  if (!engine?.top || !s.body.trim()) return bubble("⚠️", ka() ? "ჯერ შეავსეთ წერილი." : "Write the letter first.");
  const missing = Object.keys(REQUIRED).filter((n) => !s[n].trim() || /\[[^\]]+\]/.test(s[n])).map((n) => REQUIRED[n][ka() ? 0 : 1]);
  const date = new Date().toLocaleDateString("en-GB");
  const request = `CHECK this application. Reply in ${ka() ? "Georgian" : "English"}.\nTo: ${s.recipient}\nFrom: ${s.sender}\nContact: ${s.contact}\nDate: ${date}\nHeading: ${s.heading || (ka() ? "განცხადება" : "APPLICATION")}\nSubject: ${s.subject}\nBody:\n${s.body}`;
  $("#verify").disabled = true;
  $("#fix").hidden = true;
  show("wait", ka() ? "⏳ მოწმდება…" : "⏳ Auditing…");
  try {
    bubble("TchMind → Document Auditor", ka() ? "წერილი გაიგზავნა შესამოწმებლად." : "Letter sent for audit.", "peer");
    const session = await engine.resolveRemote("./partner/auditor", [], null, engine.top.manifest, engine.top.base);
    const { result } = await session.invoke({ user_message: { type: "HUMAN", text: request }, sly_data: {} });
    if (!/VERDICT:\s*(PASS|FIX)/i.test(result.text)) throw new Error(clean(result.text));
    if (App.page.version() !== version) return show("", "");
    const pass = !missing.length && /VERDICT:\s*PASS/i.test(result.text);
    const comment = result.text.replace(/VERDICT:\s*(PASS|FIX)/i, "").trim();
    notes = (missing.length ? (ka() ? "აკლია: " : "Missing: ") + missing.join(", ") + "\n" : "") + comment;
    bubble("Document Auditor", notes || "✓", "peer");
    $("#report").textContent = `${pass ? "✅ Audited & Ready" : "⚠️"}\n${notes}`;
    checked = version;
    $("#preview").dataset.review = JSON.stringify({ verdict: pass ? "PASS" : "FIX", missing, notes: comment, auditor: "Legal & Formal Document Auditor", auditedAt: new Date().toISOString() });
    show(pass ? "pass" : "fix", pass ? "✅ Audited & Ready" : (ka() ? "⚠️ გასასწორებელია" : "⚠️ Needs changes"));
    $("#fix").hidden = pass;
  } catch (error) {
    show("", "");
    bubble("⚠️", error.message);
  } finally {
    $("#verify").disabled = false;
  }
};
$("#fix").onclick = () => {
  $("#fix").hidden = true;
  ask(`${ka() ? "გაასწორე აუდიტორის შენიშვნები:" : "Please address the auditor's notes:"}\n${notes}`);
};
engine?.trace.addEventListener("event", ({ detail: e }) => {
  if (!e.kind.startsWith("remote")) return;
  if (e.phase === "start") link("wait", "● connecting");
  else link(e.status === "error" ? "fix" : "pass", e.status === "error" ? "● failed" : "● agent answered");
});

// Token meter: provider usage when reported, otherwise about 4 characters per token.
let tokens = 0;
const RATE = 0.5; // assumed USD per million tokens; real prices differ by model
const meter = () => ($("#meter").textContent = `Tokens ≈ ${tokens} · ≈ $${((tokens * RATE) / 1e6).toFixed(4)}`);
const inner = window.fetch;
window.fetch = async (input, init) => {
  const response = await inner(input, init);
  if (/\/(chat\/completions|messages)(\?|$)/.test(String(input?.url ?? input)) && response.ok) {
    response.clone().text().then((body) => {
      const total = [...body.matchAll(/"total_tokens":\s*(\d+)/g)].pop();
      tokens += total ? Number(total[1]) : Math.ceil((String(init?.body || "").length + body.length / (body.startsWith("data:") ? 6 : 1)) / 4);
      meter();
    }).catch(() => {});
  }
  return response;
};
meter();

// Detect the provider from the key's prefix. The visitor can still change it.
const KEYS = [["otk_", "https://api.otari.ai/api/v1", "alibaba/qwen3.8-flash"], ["AIza", "https://generativelanguage.googleapis.com/v1beta/openai", "gemini-2.5-flash-lite"],
  ["sk-ant-", "https://api.anthropic.com/v1", "claude-haiku-5-5"], ["sk-or-", "https://openrouter.ai/api/v1"],
  ["xai-", "https://api.x.ai/v1"], ["gsk_", "https://api.groq.com/openai/v1"], ["sk-", "https://api.openai.com/v1", "gpt-4o-mini"]];
const put = (el, value) => {
  if (!el || !value) return;
  if (el.tagName === "SELECT" && ![...el.options].some((o) => o.value === value)) el.add(new Option(value, value));
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
};
document.addEventListener("input", (e) => {
  if (e.target.id !== "ns-key") return;
  // Moonshot and DeepSeek also use "sk-": keep them if already chosen.
  if (/moonshot|deepseek/.test($("#ns-router")?.value)) return;
  const hit = KEYS.find(([prefix]) => e.target.value.trim().startsWith(prefix));
  if (hit) { put($("#ns-router"), hit[1]); setTimeout(() => put($("#ns-model"), hit[2]), 50); }
});

const relabel = () => (document.querySelectorAll("[data-ka-ph]").forEach((el) => (el.placeholder = ka() ? el.dataset.kaPh : el.dataset.enPh)), document.querySelectorAll("[data-ka]").forEach((el) => (el.textContent = ka() ? el.dataset.ka : el.dataset.en)));

new MutationObserver(relabel).observe(document.documentElement, { attributeFilter: ["lang"] });
relabel();
