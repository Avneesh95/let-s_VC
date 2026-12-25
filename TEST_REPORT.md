# Peerly — Comprehensive QA & Verification Test Report

**Application:** Peerly (MERN + Socket.IO + WebRTC P2P Mesh + PWA)  
**Test Environment:** Localhost (`frontend` on `:5173`, `backend` on `:5000`, MongoDB Atlas, Playwright Chromium with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`)  
**Known NAT Limitation:** `frontend/src/utils/iceServers.js` uses public STUN servers (`stun.l.google.com`, `cloudflare`, `twilio`) plus shared Open Relay demo TURN credentials. Dedicated TURN (`coturn` / Twilio / Metered) is not provisioned; restrictive symmetric NATs or enterprise firewalls may fail direct UDP traversal (handled gracefully with Retry UI and diagnostic guidance).

---

## Summary Counts

| Suite | Runner | Passed | Failed | Notes |
|---|---|---|---|---|
| **Frontend Unit Tests** | `node --test` | 29 | 0 | `authValidation`, `callLayout`, `callMedia`, `videoGridLayout` |
| **Backend REST API Tests** | `tests/api.test.js` | 33 | 0 | Auth, refresh rotation, friends, messages, user settings |
| **Backend Socket.IO Tests** | `tests/socket.test.js` | 15 | 0 | Auth, DMs, typing, reactions, invites, mesh signaling |
| **Backend Security & Edge Tests** | `tests/security_edge.test.js` | 11 | 0 | Token type enforcement, MIME filter, CORS, Helmet, spoofing |
| **Playwright Comprehensive E2E** | `tests/e2e/comprehensive.spec.js` | 7 | 0 | Rooms, media errors, controls/shortcuts, `getStats()`, 2–6 grid screenshots, chat, PWA/breakpoints |
| **Frontend Production Build** | `vite build` | 1 | 0 | Clean bundle (`428.23 kB` JS, `61.44 kB` CSS) |
| **TOTAL** | **All Automated Suites** | **96** | **0** | **100% Pass Rate after final fixes** |

---

## Full Test Matrix

| ID | Area | Scenario | Steps | Expected | Actual | Status | Fix |
|---|---|---|---|---|---|---|---|
| **1.1** | Auth / Room | Create & join room via code/link | Click `New` on `/`, join as guest | Room created, video tile mounts | Mounted cleanly | **PASS** | - |
| **1.2** | Auth / Room | Join invalid/short room ID | Navigate to `/room/AB` | Clear `room-error` message, no crash | `"Invalid room details"` shown | **PASS** | - |
| **1.3** | Auth / Room | Empty name, XSS/emoji in name | Submit `""`, `<script>window.__xss=1</script>🔥Tester` | Empty rejected; XSS does not execute | Empty blocked; `window.__xss` undefined | **PASS** | - |
| **1.4** | Auth / Room | Same user in two tabs / refresh mid-call | Reload `/room/:code` mid-call | Rejoins cleanly without ghost tiles | Rejoined cleanly | **PASS** | - |
| **1.5** | Auth / Room | Room full (> 6 peers) | 7th peer emits `join-room` | Friendly `"Room is full (max 6 participants)"` | Verified in `security_edge.test.js` | **PASS** | - |
| **1.6** | Auth / Room | Minimize / Back-button navigation | Click Minimize -> hang up bubble | Call stays alive as floating bubble on `/chat` or `/` | Bubble rendered & hung up cleanly | **PASS** | - |
| **2.1** | Media / Devices | Permission denied, no device, camera in use | Mock `NotAllowedError`, `NotFoundError`, `NotReadableError` | Distinct actionable error messages | Initially generic; now distinct per error | **PASS** | Fixed in `GroupCall.jsx` |
| **2.2** | Media / Devices | Autoplay & echo check | Inspect local `<video>` `muted` property | Local `<video muted === true>` | `true` (no self-audio loop) | **PASS** | - |
| **3.1** | Call Controls | Rapid spam clicks + `M`, `V`, `C` shortcuts | Click mic 3x; press `m`, `v`, `c` | State, icons, and tracks toggle accurately | `M` and `V` initially failed (stale closure) | **PASS** | Fixed `toggleMic`/`toggleCamera` with `localStreamRef` |
| **3.2** | Call Controls | Screen share start/stop & `onended` | Start share, stop via button, fire `track.onended` | Video track swaps & restores camera | Worked cleanly | **PASS** | - |
| **3.3** | Call Controls | Screen share on mobile (unsupported) | Emulate mobile without `getDisplayMedia` | Share button hidden | Hidden cleanly | **PASS** | - |
| **3.4** | Call Controls | Copy link toast & ARIA labels | Click Copy Link; check all buttons for `aria-label` | Toast shown; 0 unlabeled buttons | Toast shown; 0 missing `aria-label` | **PASS** | - |
| **4.1** | WebRTC / Signaling | 1:1 & 2..6 peer mesh + `getStats()` | Connect 2 peers, inspect `outbound-rtp`/`inbound-rtp`; scale to 6 | `bytesSent > 0`, `bytesReceived > 0`, 6 tiles | Verified via `getStats()` & 6-peer grid | **PASS** | - |
| **4.2** | WebRTC / Signaling | Offline → online recovery | `setOffline(true)` -> `false` | Socket & tiles recover cleanly | Recovered 2 tiles | **PASS** | - |
| **4.3** | WebRTC / Signaling | Adaptive bitrate on participant count change | Join/leave peers mid-call | Existing senders re-apply quality profile | `applyQualityProfile` missed `participants` dep | **PASS** | Added `participants` to effect deps |
| **4.4** | WebRTC / Signaling | STUN-only symmetric NAT failure | Inspect `iceServers.js` & failed UI | Retry button + clear limitation | Documented limitation; Retry UI present | **PASS** | - |
| **5.1** | Video Grid Layout | 2..6 peers on Mobile (`390x844`) & Laptop (`1366x768`) | Join 6 peers, capture screenshots, check overflow | Zero scrollbars, WhatsApp/imo grid layouts | All 10 grid screenshots + zero overflow | **PASS** | - |
| **5.2** | Video Grid Layout | Orientation change mid-call | Resize `390x844` -> `844x390` at 6 peers | Live re-layout to 3×2 without scroll | Captured & zero overflow | **PASS** | - |
| **6.1** | Chat | Empty blocked, XSS, emojis, unread badge | Send `"   "`, `<img onerror=...>`, 15 messages | Whitespace disabled; XSS escaped; badge shown | Worked cleanly | **PASS** | - |
| **6.2** | Chat | In-call chat auto-scroll & mobile sheet | Open chat on `390x844` with 16 messages | Scrolls to newest message | Initially failed (`chatBottomRef` not rendered) | **PASS** | Rendered `<div ref={chatBottomRef} />` |
| **7.1** | UI / UX / A11y | Breakpoints `320..1920`, touch targets ≥ 44px, inputs ≥ 16px | Test `/`, `/login`, `/register` at 7 widths | Zero horizontal overflow, ≥44px buttons, `h-dvh` | Passed; upgraded guest/chat inputs to `text-base` | **PASS** | Updated `GroupCall.jsx` inputs & `h-dvh` |
| **8.1** | PWA | Manifest, icons, `sw.js` | Fetch `/manifest.json` & `/sw.js` | Valid manifest & SW script (registered in PROD) | 200 OK, valid manifest & SW | **PASS** | - |
| **9.1** | Backend / DB | REST routes, avatar MIME filter, token type | Run `api.test.js` + `security_edge.test.js` | Invalid token types → 401; non-image avatar → 400 | Initially returned 500/404/500 | **PASS** | Fixed `middleware/auth.js` & `routes/users.js` |
| **10.1** | Security | NoSQL `$gt`, CORS, Helmet, `call-invite-response` spoof | Run `security_edge.test.js` | Sanitized/rejected, no secret leaks, spoof blocked | All 11 security checks passed | **PASS** | Hardened `socket.js` `call-invite-response` |
| **11.1** | Performance | Bundle size & build check | `npm run build` | Clean production build | `428.23 kB` JS, `61.44 kB` CSS | **PASS** | - |

---

## Bugs Fixed (Root Cause & Files Changed)

1. **Auth Middleware Accepted Non-Access Tokens (`chat-app/backend/middleware/auth.js`)**
   - *Before*: `protect` accepted guest tokens (`guest_xxx`) and `call-decline` tokens, causing 500 `CastError` or 404 on `/api/users`.
   - *After*: Enforces `decoded.type === "access" && decoded.id`, returning HTTP 401 immediately.
2. **Avatar Upload Lacked MIME Filter & Multer Error Handling (`chat-app/backend/routes/users.js`)**
   - *Before*: `POST /api/users/me/avatar` accepted arbitrary files (e.g., `text/html`) and threw 500 on multer errors.
   - *After*: Enforces `ALLOWED_MIME_TYPES` (`jpeg`, `png`, `gif`, `webp`) and returns clean HTTP 400 JSON errors.
3. **Unvalidated `call-invite-response` Target (`chat-app/backend/socket/socket.js`)**
   - *Before*: Any socket knowing a `roomCode` could emit `call-invite-response`.
   - *After*: Verifies `pendingInvites.get(roomCode)` matches both `calleeId === socket.userId` and `callerId === to`.
4. **Stale Closure Broke `M` & `V` Keyboard Shortcuts (`chat-app/frontend/src/pages/GroupCall.jsx`)**
   - *Before*: Keyboard listener (`[]` deps) captured initial `localStream === null`.
   - *After*: `toggleMic` and `toggleCamera` read `localStreamRef.current` via `useCallback`.
5. **In-Call Chat Auto-Scroll Broken (`chat-app/frontend/src/pages/GroupCall.jsx`)**
   - *Before*: `chatBottomRef` was scrolled in `useEffect` but never attached in JSX.
   - *After*: Rendered `<div ref={chatBottomRef} />` at the end of the chat list and removed `break-all`.
6. **Adaptive Bitrate Not Re-Applied When Peers Join/Leave (`chat-app/frontend/src/pages/GroupCall.jsx`)**
   - *Before*: Quality profile effect only depended on `[localStream]`.
   - *After*: Added `participants` to dependencies so existing peer senders adapt when room size changes.
7. **Generic Media Errors, `<16px` Mobile Inputs, & `md:h-screen` (`chat-app/frontend/src/pages/GroupCall.jsx`)**
   - *After*: Differentiated `NotAllowedError`, `NotFoundError`, `NotReadableError`; upgraded mobile inputs to `text-base`; used `h-dvh`.

---

## Grid Screenshots Captured (`chat-app/frontend/tests/screenshots/grid/`)
- Mobile (`390x844`): `mobile_390x844_2peers.png` through `mobile_390x844_6peers.png`
- Mobile Landscape (`844x390`): `mobile_landscape_844x390_6peers.png`
- Laptop (`1366x768`): `laptop_1366x768_2peers.png` through `laptop_1366x768_6peers.png`

---

## Needs Manual Verification (Environment Limitations)
1. **Real iOS Safari & Android Chrome PWA/WebRTC:** Test on physical iOS/Android devices over HTTPS to verify mobile virtual keyboard push-up in chat, `getUserMedia` front/rear physical camera switching, and OS push notification Wake/Answer/Decline when the PWA is closed.
2. **Symmetric NAT / Restrictive Firewall:** Test between two devices on separate cellular/corporate networks; confirm the Retry UI displays cleanly instead of an infinite spinner.
3. **Physical Hardware Unplugging & 15–30 Min Soak Test:** Unplug a USB webcam/mic mid-call and run a 6-peer session for 20+ minutes while monitoring Chrome Task Manager memory.

---

## Top 5 Recommended Improvements
1. **Provision Dedicated TURN (Coturn / Twilio NTS / Metered):** Replace shared Open Relay demo credentials in `iceServers.js` with dedicated TURN credentials (fetched dynamically via short-lived REST credentials) for reliable traversal on symmetric NATs.
2. **Adopt an SFU (LiveKit / mediasoup) for > 6 Peers:** Mesh P2P requires $N-1$ uploads per peer; an SFU lets each client upload once and unlocks 10–50+ person calls.
3. **Add `socket.io-client` to `backend/package.json` `devDependencies`:** Currently backend tests import it from `../../frontend/node_modules/socket.io-client`.
4. **Add Unfriend / Block User Endpoint:** Currently `friends.js` supports add/accept/reject but has no `DELETE /api/friends/:userId`.
5. **Run Lighthouse CI on `vite preview` Production Build:** Automate Lighthouse Performance, Accessibility (≥90), Best Practices, and PWA audits in GitHub Actions.
