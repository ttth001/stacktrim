# StackTrim — Open Agentic AI & SaaS Subscription Audit Desk

**Live Open Agentic Website**: https://ttth001.github.io/stacktrim/  
**Public Network URL**: `https://ttth001.github.io/stacktrim/stacktrim_desk`  
**Specification**: Worldwide Agentic Web MVP Profile 0.3 (Neuro SAN HOCON + Browser Runtime + BYOK + Action Bridge)

## Why StackTrim Exists

Developers and everyday users routinely subscribe to 4–8 overlapping closed AI platforms ($100–$300+/month) just to access chat, coding, web search, and research features. **StackTrim** turns that exact walled-garden problem into an open, privacy-first **Open Agentic Website** that runs 100% inside the visitor's browser:

- **Zero-Key Deterministic Workbench**: Audit overlapping subscriptions via a minimum-cost capability cover algorithm, calculate exact BYOK pay-per-token break-even volumes, compare 12-month cashflow in a live SVG chart, and seal Web Crypto **SHA-256 hash-chained Trim Plan Receipts** with 1-byte tamper verification—all with no API key required.
- **3-Agent Browser-Native Network (`stacktrim_desk`)**:
  - `stacktrim_concierge` (Front Agent): Audits stacks, runs hypothetical break-even math, updates visible subscriptions, and routes specialist requests.
  - `trim_commit_specialist` (Irreversible Isolation Agent): Isolated specialist for `website_commit_trim_plan` with optimistic version locking (`expectedVersion`), annual savings verification (`expectedAnnualSavingsUsd`), explicit browser confirmation dialog, and browser-local `sly_data` receipt seal code (`private_receipt_code`).
  - `open_web_scout` (Cross-Site Peer Coordinator): Contacts vetted peer Agentic Websites only after explicit visitor approval on the consent card, keeping requests anonymous (< 140 chars) and keeping personal budget caps strictly local.
- **Live Cross-Origin Peer Composition**:
  - **Pricing Beacon** (`https://pricing-beacon-hub.github.io/pricing_beacon`): Queries 470+ live AI model token prices and verified cloud compute rate cards.
  - **Pinned** (`https://kaushik-srinivasan.github.io/pinned/pinned_index`): Discovers vetted, SHA-256 fingerprinted open agentic websites that replace closed paid SaaS apps.
- **Reusable Open Infrastructure (Public Action Bridge)**:
  - Any Open Agentic Website can invoke StackTrim's network and access 3 public read-only deterministic actions (`get_desk_state`, `audit_overlap_catalog`, `compute_breakeven`) via `bridge/bridge-actions.js` (`callerOrigins: ["*"]`) without ever accessing visitor-private state.

## Privacy & Inference Disclosure

- The deterministic workbench runs 100% locally in your browser; your personal monthly budget cap stays in browser-local memory and is never sent to external peer websites.
- When you chat with the embedded assistant, your messages and the page data the assistant reads are sent to the LLM provider you select under **⚙ AI model settings** (Mozilla Otari, OpenRouter, or any CORS-enabled provider) using your own API key.
- If you test locally on `localhost` or `127.0.0.1` with your own key, select **Delete setup** under **Advanced settings (optional)** and close the tab when finished.

## Local Run & Verification

Requires **Node.js 22+**.

```bash
# 1. Run unit & integration tests (real runtime + ScriptedModel, zero API key needed)
node --test "tests/*.test.mjs"

# 2. Rebuild / check generated network & discovery artifacts (from cognizant-ai-labs/agentic-web)
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs stacktrim_desk.hocon --manifest agent-manifest.json --check

# 3. Serve locally with CORS headers
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8083

# 4. Run the official Open Agentic Web Challenge Stage 1 conformance checker
node <agentic-web>/conformance/check_site.mjs http://127.0.0.1:8083/ --local-site --scripted-only
```

## License

MIT
