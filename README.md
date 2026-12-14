# Company Foundation Pack

This is the first software foundation for the multi-industry AI company planned inside the existing SIGNALS / Trading Office project.

## Files
- `company/CHARTER.md` — founding policy.
- `company/registry.json` — initial agent and department registry.
- `company/runtime.js` — browser-side company state engine with persistent agent, task, project and audit records.

## Important current limitation
This is an operational state and governance foundation, not a conscious or independently reasoning AI model. It does not discover facts from the internet by itself, call an LLM, hire people, spend money, publish, or execute trades. Those capabilities must be connected later through explicitly permissioned research/model/tool adapters. The runtime never fabricates research findings.

## Integration plan
1. Add the `company/` folder and files to the SIGNALS repository without replacing existing scanner files.
2. Load `company/runtime.js` from `index.html` after the page markup and before the closing `</body>`.
3. Connect the existing office UI to `window.CompanyOS` events. Only show agent movement or work animations when corresponding runtime events occur.
4. Replace the current random maintenance/crew simulation and random demo-signal fallback with real task events and the existing `scanner/latest.json` feed.
5. Add authenticated research/model adapters and approval workflows before enabling broader autonomous discovery.

## Browser storage
The initial runtime uses localStorage on the device/browser. This is suitable for a first single-device prototype, not multi-device or secure company-wide storage. A server-side database and authentication are required before sensitive or multi-user use.
