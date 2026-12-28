// Talk to the assistant: speech to text, send after a pause, read the reply aloud.
import "./site.js";
// The reply is always shown as text too, so nothing is lost if audio fails.
const $ = (s) => document.querySelector(s);
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
const PAUSE = 2000;
const ka = () => document.documentElement.lang !== "en";
const say = (kaText, enText) => (ka() ? kaText : enText);

const bar = document.createElement("div");
bar.id = "voice";
const mic = document.createElement("button"), hush = document.createElement("button"), state = document.createElement("span");
mic.type = hush.type = "button";
mic.textContent = "🎤"; mic.title = "Voice";
hush.textContent = "🔇"; hush.title = "Stop audio"; hush.hidden = true;
state.setAttribute("role", "status");
bar.append(hush, state);
$("#agent-app").before(bar);
mic.id = "mic";
$("#ns-input")?.after(mic);

let recognition = null, timer, heard = "", waiting = false, known = new Set();
const replies = () => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].filter((m) => !/ns-turn-status|ns-consent|ns-linker/.test(m.className));
const quiet = () => { synth?.cancel(); hush.hidden = true; };

function speak(text) {
  if (!synth) return;
  quiet();
  const lang = /[\u10A0-\u10FF]/.test(text) ? "ka" : "en";
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (!voice && lang === "ka") { state.textContent = "ქართული ხმა ამ ბრაუზერში არ არის. პასუხი ტექსტად წაიკითხეთ (ხმისთვის სცადეთ Microsoft Edge)."; return; }
  // Short pieces: browsers can freeze on one long utterance.
  const parts = text.replace(/[*#_`|]/g, " ").match(/[^.!?\n]{1,180}[.!?\n]?/g) || [];
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = lang === "ka" ? "ka-GE" : "en-US";
    if (voice) u.voice = voice;
    if (i === parts.length - 1) u.onend = () => (hush.hidden = true);
    u.onerror = () => (hush.hidden = true);
    synth.speak(u);
  });
  hush.hidden = !parts.length;
}

function send() {
  clearTimeout(timer);
  const text = heard.trim(), input = $("#ns-input"), button = $("#ns-send");
  heard = "";
  if (!text || !input) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  if (!button || button.disabled) { state.textContent = say("ტექსტი ველშია, გაგზავნეთ ხელით.", "Text is in the box, press Send."); return; }
  known = new Set(replies());
  waiting = true;
  state.textContent = "";
  button.click();
}

function start() {
  quiet();
  heard = "";
  const r = new Recognition();
  r.lang = ka() ? "ka-GE" : "en-US";
  r.continuous = true;
  r.interimResults = true;
  r.onresult = (e) => {
    heard = [...e.results].map((x) => x[0].transcript).join(" ");
    state.textContent = heard;
    clearTimeout(timer);
    timer = setTimeout(() => r.stop(), PAUSE);
  };
  r.onerror = (e) => {
    state.textContent = e.error === "not-allowed" ? say("მიკროფონზე წვდომა აკრძალულია. დაუშვით მისამართის ზოლში.", "Microphone blocked. Allow it in the address bar.")
      : e.error === "no-speech" ? say("ხმა არ გაისმა.", "No speech heard.") : say("ხმის ამოცნობა ვერ მოხერხდა: ", "Voice recognition failed: ") + e.error;
  };
  r.onend = () => { recognition = null; mic.classList.remove("on"); mic.textContent = "🎤"; send(); };
  try { r.start(); } catch { return; }
  recognition = r;
  mic.classList.add("on");
  mic.textContent = "⏹";
  state.textContent = say("გისმენთ…", "Listening…");
}

mic.onclick = () => (recognition ? recognition.stop() : start());
hush.onclick = quiet;
if (!Recognition) { mic.disabled = true; state.textContent = say("ამ ბრაუზერში ხმა არ მუშაობს. გამოიყენეთ Chrome ან Edge.", "Voice needs Chrome or Edge."); }

let settle;
new MutationObserver(() => {
  if (!waiting) return;
  clearTimeout(settle);
  settle = setTimeout(() => {
    if ($("#ns-msgs .ns-turn-status")) return;
    const fresh = replies().filter((m) => !known.has(m));
    if (!fresh.length) return;
    waiting = false;
    speak(fresh.map((m) => m.innerText).join("\n"));
  }, 1200);
}).observe($("#agent-app"), { childList: true, subtree: true, characterData: true });
$("#ns-newchat")?.addEventListener("click", () => { waiting = false; quiet(); });
