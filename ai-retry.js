// Gemini only: prefer flash-lite, retry on HTTP 503, fall back if a model is unavailable.
const native = window.fetch.bind(window);
const PRESET = "gemini-3.8-flash", PREFERRED = "gemini-2.5-flash-lite", BACKUP = "gemini-3.5-flash-lite";
window.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  let body;
  try { body = JSON.parse(init.body); } catch {}
  if (!url.startsWith("https://generativelanguage.googleapis.com/") || !body?.model) return native(input, init);
  const chosen = body.model.replace("models/", "");
  // A model the visitor picked is kept; only the runtime's preset is replaced.
  const models = chosen === PRESET ? [PREFERRED, BACKUP, PRESET] : [chosen];
  let response;
  for (const model of models) {
    for (const wait of [1000, 2000, 0]) {
      response = await native(input, { ...init, body: JSON.stringify({ ...body, model: "models/" + model }) });
      if (response.status !== 503 || !wait || init.signal?.aborted) break;
      await new Promise((r) => setTimeout(r, wait));
    }
    if (![403, 404, 503].includes(response.status)) break;
  }
  return response;
};
