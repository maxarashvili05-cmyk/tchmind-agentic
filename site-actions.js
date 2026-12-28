import { App } from "./script.js";
import { TEMPLATES } from "./templates.js";

const obj = (properties, required = []) => ({ type: "object", additionalProperties: false, properties, required });
const str = { type: "string", maxLength: 4000 };

export function registerActions(actions) {
  actions.register({ name: "list_templates", effect: "read", inputSchema: obj({ language: { type: "string", enum: ["ka", "en"] } }, ["language"]),
    description: "List the site's ready letter templates. Call first when the visitor describes a need.",
    execute: ({ language }) => TEMPLATES.map((t) => { const [name, recipient, heading, subject, body] = t[language]; return { name, recipient, heading, subject, body }; }) });
  actions.register({ name: "read_letter", effect: "read", inputSchema: obj({}),
    description: "Read the letter currently on the page and its version. Call before reviewing, editing or downloading.",
    execute: () => App.page.getState() });
  actions.register({ name: "fill_letter", effect: "write",
    description: "Put text into the letter form. Send only the fields to change. language is ka or en.",
    inputSchema: obj({ language: { type: "string", enum: ["ka", "en"] }, recipient: str, sender: str, contact: str, heading: str, subject: str, body: str }),
    execute: (args) => App.page.fill(args) });
  actions.register({ name: "translate_letter", effect: "write",
    description: "Replace the whole letter with its translation. Send every field, translated, even if empty. Call website_read_letter first.",
    inputSchema: obj({ language: { type: "string", enum: ["ka", "en"] }, recipient: str, sender: str, contact: str, heading: str, subject: str, body: str },
      ["language", "recipient", "sender", "contact", "heading", "subject", "body"]),
    execute: (args) => {
      const before = App.page.getState();
      args = { ...args, body: String(args.body).replace(/\\n/g, "\n") };
      const wrong = ["recipient", "heading", "subject", "body"].filter((n) => {
        if (!before[n].trim()) return false;
        const lines = String(args[n]).split(/\n+/).filter((x) => x.trim()).map((x) => x.replace(/\[[^\]]*\]|\S+@\S+|https?:\S+/g, ""));
        const geo = (x) => (x.match(/[\u10A0-\u10FF]/g) || []).length, lat = (x) => (x.match(/[A-Za-z]/g) || []).length;
        return !lines.length || lines.some((x) => (args.language === "ka" ? lat(x) > geo(x) : geo(x) > 0));
      });
      return wrong.length ? { ok: false, reason: `Not fully translated: ${wrong.join(", ")}. Translate every line and call again.` } : App.page.fill(args);
    } });
  actions.register({ name: "download_letter", effect: "irreversible",
    description: "Download the letter as a text file, only when asked. First call website_read_letter and pass its version.",
    inputSchema: obj({ expectedVersion: { type: "integer" } }, ["expectedVersion"]),
    execute: (args) => args.expectedVersion === App.page.version() ? App.page.download() : { ok: false, reason: "The letter changed. Read it again." } });
}
