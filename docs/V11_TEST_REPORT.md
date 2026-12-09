# Critical verification — licensed-art preview
- PASS: npm ci (baseline; dependencies unchanged), npm test including TypeScript, npm run build.
- PASS: 360×800, 390×844, 844×390, 1366×900 UI/input/settings persistence; no page errors or missing asset responses.
- PASS: actual browser 20-wave campaign using earned gold and normal DOM/canvas input, upgrades, mini/final boss, victory. Evidence: artifacts/v11-visual/campaign-browser.json and gameplay-75s.mp4 (75 seconds, H.264 + AAC).
- PASS: Canvas fallback legacy V8 save, pause, reload and checkpoint on desktop/mobile. WebGL visual references updated after documented 17.21% intentional prototype-to-licensed-art change; unchanged comparison threshold.
- PASS: actual REA browser capture, 257 retained events, 84 successful local requests, no failed transactions; licensed-runtime-evidence.json retains screenshots/DOM/accessibility/storage. No claim of aesthetic certification or native analysis.
- PASS: source asset and deployed-file hash inventory; CC BY-SA 3.0 credits/license included in deployment.
- PASS: preview root and deployed attribution file return HTTP 200 through Vercel connector; deployment target is Preview, branch d28853b.
- NOT TESTED: physical-phone 60 FPS; final-art performance acceptance. Earlier software GPU misses predate selected art and are not a hardware result. Human visual acceptance pending.

Known limitations and handoff: V11_KNOWN_ISSUES.md, V11_HANDOFF.md. No production deployment or merge.
