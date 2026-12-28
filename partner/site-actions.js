export function registerActions(actions) {
  actions.register({ name: "read_notice", effect: "read", description: "Read the notice on this page.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: () => ({ notice: document.querySelector("#notice").textContent }) });
}
