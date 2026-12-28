# TchMind
Open agentic website that turns plain words into a formal application in Georgian or English. Static files only: agents run in the browser.

Run: `python -m http.server 8000`, open http://localhost:8000. Add your LLM key in the settings below the chat (default router: Otari).

Deploy: upload these files to GitHub Pages, Netlify or any HTTPS host that sends `Access-Control-Allow-Origin: *`.

Files: `agent-manifest.json`, `tchmind.network.json` (network), `runtime/` (from cognizant-ai-labs/agentic-web, Apache 2.0).

Updated for the hackathon: rebuilt the earlier TchMind AI (Next.js/Python server) as a browser-only agentic site.

Before publishing run: python set_url.py https://USERNAME.github.io/tchmind (sets the partner address).
The auditor (partner/) is a separate agent with its own prompt. It is an AI review, not legal advice.

Local run: python serve.py (adds the CORS header the checker needs).
Check: node conformance/check_site.mjs <your site URL> (from the official repository; set CONFORMANCE_OTARI_API_KEY for the real-model step).
