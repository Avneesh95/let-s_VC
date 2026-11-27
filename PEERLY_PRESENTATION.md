# PEERLY: College Presentation & Defense Guide

**College / Institute:** Rajarshi Rananjaya Sinh Institute of Management and Technology (RRSIMT)  
**Project Category:** Mini Project Presentation  
**Project Title:** Peerly – P2P WebRTC Video Calling & Real-Time Communication Platform  
**Submitted To:** Mr. Manish Kumar  
**Submitted By:** Avneesh Kumar Mishra  

---

## Slide 1: Front Page / Title Slide

### Visual Layout
- **Theme:** Clean, academic & modern dark navy background with subtle neon gold/amber accents.
- **Header:** Institutional header with college name.
- **Center:** Bold project title and concise subtitle.
- **Footer Columns:** Left side: "Submitted To", Right side: "Submitted By".

### Slide Content
```text
========================================================================================
       RAJARSHI RANANJAYA SINH INSTITUTE OF MANAGEMENT AND TECHNOLOGY (RRSIMT)
                       Department of Computer Science & Engineering
========================================================================================

                                  MINI PROJECT PRESENTATION

                                          PEERLY
               Serverless Peer-to-Peer WebRTC Video Calling Platform
                       With Adaptive Group Mesh & PWA Support

----------------------------------------------------------------------------------------
Submitted To:                                              Submitted By:
Mr. Manish Kumar                                           Avneesh Kumar Mishra
Assistant Professor / Project Guide                        Roll No / Scholar ID
Department of CSE, RRSIMT                                  B.Tech (Computer Science & Engg.)
========================================================================================
```

### Speaker Notes (What to say to the panel)
> *"Respected guide Mr. Manish Kumar Sir and esteemed members of the evaluation committee, good morning. I am Avneesh Kumar Mishra, and today I am honored to present my Mini Project titled 'Peerly' — a next-generation, serverless, peer-to-peer WebRTC video calling and real-time collaboration platform developed here at Rajarshi Rananjaya Sinh Institute of Management and Technology. Over the next few minutes, I will walk you through the real-world communication challenges we faced, how Peerly solves them with modern browser technologies, why our platform is fundamentally different from traditional tools like Zoom and Google Meet, and how we engineered its responsive architecture."*

---

## Slide 2: Project Overview & Presentation Agenda

### Visual Layout
- Two-column layout: High-level snapshot card on left, agenda roadmap on right.

### Slide Content
- **Project Snapshot:**
  - **Core Technology:** WebRTC (Real-Time Communication), Socket.IO (Signaling), React 18, Node.js/Express, MongoDB, TailwindCSS, PWA.
  - **Architecture:** Decentralized Mesh P2P (Zero media relay server).
  - **Device Support:** 100% responsive (Mobile 360px up to 4K Desktop 1920px+).
- **Agenda:**
  1. The Core Problems We Faced in Real-Time Web Communications
  2. The Peerly Solution & Architectural Philosophy
  3. Why Peerly is Different (Competitive Analysis)
  4. WhatsApp/imo-Style Dynamic Group Layout Engine (2–6 Peers)
  5. Performance Engineering: Overcoming Mesh Bandwidth Bottlenecks
  6. Comprehensive Testing & Quality Assurance (86 Passing Automated Tests)
  7. Conclusion & Future Roadmap

### Speaker Notes
> *"To give you a roadmap of today's presentation: I will first address the core technical and economic bottlenecks in existing enterprise video software. Then I will demonstrate how Peerly eliminates these bottlenecks, detail our proprietary responsive grid system, explain how we solved bandwidth saturation for 6-peer calls, and finally review our exhaustive verification results."*

---

## Slide 3: The Problem We Faced (Core Challenges)

### Visual Layout
- 4 red-accented challenge cards highlighting distinct pain points.

### Slide Content
1. **Excessive Infrastructure & Bandwidth Costs (Centralized Bottlenecks):**
   - Conventional platforms (Zoom, Teams, Google Meet) route all audio/video streams through centralized cloud media servers (SFUs/MCUs).
   - This requires massive server infrastructure, gigabytes of continuous cloud bandwidth, and high monthly operating costs that make standard video calling prohibitive for small institutions or budget projects.

2. **Privacy Vulnerabilities & Centralized Data Exposure:**
   - Central media servers decrypt, process, and re-encode every stream.
   - User video, audio, and chat packets are exposed to the server owner, leaving sensitive academic, medical, or personal conversations vulnerable to server-side logging or breaches.

3. **High User Friction & Bloatware Requirements:**
   - Most solutions mandate heavy native downloads (150MB+ desktop/mobile apps), complex user onboarding, or mandatory account creation just to participate in a brief meeting.

4. **Poor Mobile Video Layouts & Aspect Ratio Distortion:**
   - Web video clients frequently suffer from letterboxing, stretched video tiles, vertical page overflow, and broken Picture-in-Picture on smartphones during group calls.

5. **The Mesh Bandwidth Explosion Trap:**
   - Naïve peer-to-peer implementations collapse when scaling from 2 to 6 participants because $N-1$ uploads saturate standard domestic broadband and mobile data uplinks.

### Speaker Notes
> *"When analyzing existing video calling platforms, we discovered three critical problems: First, centralized cloud media servers (SFUs) cost thousands of dollars every month to decode and forward video, making them inaccessible for lightweight deployment. Second, because those servers decode your stream, they possess the keys to inspect or record your data. Third, on mobile devices, most web calling apps suffer from severe UI degradation — video tiles get squished, page scrollbars appear, and video quality stutters as soon as more than two people join. We asked: Can we build a zero-cost, privacy-first platform that runs entirely in the browser with zero downloads and a smooth WhatsApp-grade UI?"*

---

## Slide 4: The Peerly Solution

### Visual Layout
- Flow diagram illustrating the transition from heavy server relay to lightweight direct browser-to-browser streaming.

### Slide Content
- **Zero-Media Serverless Architecture:**
  - Audio and video flow directly between participant browsers using **WebRTC Peer-to-Peer Mesh**.
  - The Node.js server acts strictly as a lightweight **Signaling Relay** (exchanging SDP Offer, Answer, and ICE candidates via Socket.IO) and never touches a single frame of user video.
- **Zero-Friction 1-Click Guest Access:**
  - Anyone can join a call immediately: simply enter the room code, type your name, and you are in the meeting within 1 second. No mandatory registration or app store downloads required.
- **Progressive Web App (PWA) Standard:**
  - Peerly installs directly from the browser onto Android, iOS, Windows, and macOS as a native-feeling 2MB PWA with offline caching and background Web Push notifications.
- **WhatsApp/imo-Inspired Responsive Layout:**
  - A custom mathematical CSS Grid engine supporting 1 to 6 participants that adapts seamlessly between phone portrait, phone landscape, tablet, and desktop viewports.

### Speaker Notes
> *"Peerly's answer is an intelligent WebRTC mesh architecture. Instead of funneling video through expensive servers, Peerly establishes direct encrypted peer-to-peer UDP tunnels between user browsers. The server only handles lightweight JSON signaling messages. Once the two browsers exchange connection metadata, the media streams flow directly from device to device. We packaged this into an installable Progressive Web App (PWA) with instant guest access, so students or teachers can launch a call with just a link."*

---

## Slide 5: Why Peerly is Different (Competitive Edge)

### Visual Layout
- Side-by-side comparison table evaluating Peerly against Zoom, Google Meet, and standard open-source WebRTC clones.

### Slide Content

| Feature / Metric | Commercial SFUs (Zoom / Meet) | Basic WebRTC Clones | **Peerly (Our Platform)** |
|---|---|---|---|
| **Media Routing** | Centralized Cloud SFU/MCU | P2P (Unconstrained) | **Decentralized Adaptive Mesh** |
| **Server Bandwidth Cost** | Extremely High ($$$/GB) | Low | **Virtually Zero (Signaling Only)** |
| **Privacy & Encryption** | Decrypted at server level | End-to-End | **100% Cryptographic P2P (DTLS-SRTP)** |
| **Mobile Group Grid** | Rigid / Desktop-biased | Broken / Overflowing | **WhatsApp/imo Style (Dynamic 1–6)** |
| **Bandwidth Management** | Server-side transcode | None (Crashes at 4+ peers) | **Dynamic Sender Profiles (setParameters)** |
| **Installation Requirement**| 150MB+ App download | Browser only | **Installable 2MB PWA + Web Share** |
| **1-to-1 Mobile Experience** | Clunky split view | Split view | **Corner-snapping draggable PiP with tap-to-swap** |

### Key Differentiators:
1. **Dynamic Bandwidth Quality Profiles:** Automatically scales resolution from 720p down to 360p as participants enter, slashing upload load by over 75%.
2. **Deterministic UI Mathematics:** 12-column grid system computes exact column spans and offsets so that odd counts (3 or 5 peers) remain perfectly centered without black voids.
3. **No Black/Frozen Tiles:** Fallback avatar generation with animated initials and glowing active-speaker boundary detection.

### Speaker Notes
> *"What makes Peerly truly unique? First, privacy: because we use direct DTLS-SRTP encryption, not even our backend administrator can see or hear your conversation. Second, cost: while Zoom pays millions for media servers, Peerly costs almost zero to operate because our server only routes tiny text signaling packets. Third, user experience: traditional WebRTC projects crash on mobile phones when 4 or 5 people join. Peerly actively monitors participant count and automatically throttles resolution and framerate so that a 6-peer call stays smooth on modest 4G connections."*

---

## Slide 6: System Architecture & WebRTC Protocol Flow

### Visual Layout
- Three-stage sequence diagram: Signaling $\rightarrow$ NAT Traversal $\rightarrow$ Direct P2P Media.

### Slide Content
```mermaid
sequenceDiagram
    autonumber
    actor Alice as Peer A (Alice)
    participant Signaling as Socket.IO Server
    participant STUN as Google STUN Server
    actor Bob as Peer B (Bob)

    Alice->>Signaling: join-room (Room: GROUP99)
    Bob->>Signaling: join-room (Room: GROUP99)
    Signaling-->>Bob: existing-participants [Alice]
    
    Bob->>STUN: Query public reflexive IP/Port
    STUN-->>Bob: Public candidate (srflx)
    
    Bob->>Signaling: room-offer (SDP Offer)
    Signaling->>Alice: room-offer (SDP Offer)
    
    Alice->>STUN: Query public reflexive IP/Port
    STUN-->>Alice: Public candidate (srflx)
    
    Alice->>Signaling: room-answer (SDP Answer)
    Signaling->>Bob: room-answer (SDP Answer)
    
    Bob->>Signaling: room-ice-candidates (Batched)
    Alice->>Signaling: room-ice-candidates (Batched)
    Signaling->>Alice: Relay candidates
    Signaling->>Bob: Relay candidates
    
    Note over Alice,Bob: Direct Encrypted UDP Tunnel Established (DTLS-SRTP)
    Alice<<-->>Bob: Bidirectional Audio / Video Stream (Zero Server Load)
```

### Protocol Highlights:
- **Signaling:** Socket.IO over HTTP long-polling transport for maximum firewall penetration.
- **NAT Traversal:** STUN (`stun:stun.l.google.com:19302`) discovers public IP/port mappings.
- **Security:** DTLS (Datagram Transport Layer Security) handshake negotiates keys; SRTP encrypts all media.

### Speaker Notes
> *"Here is how a call is born in Peerly: When Bob enters Alice's room, Bob asks our Socket.IO server who is already present. The server replies with Alice's ID. Both browsers contact Google's public STUN server to discover their own public IP addresses. Bob creates an SDP Offer containing his supported codecs; the server relays it to Alice. Alice returns an SDP Answer and ICE candidates. Once candidate pairs match, the browsers bypass the server entirely and establish a direct peer-to-peer encrypted tunnel. Even if our server shuts down right after signaling, Alice and Bob can continue talking uninterrupted!"*

---

## Slide 7: WhatsApp/imo-Style Dynamic Grid Layout Engine

### Visual Layout
- Visual representation of the grid states from 1 to 6 participants on mobile portrait vs laptop desktop.

### Slide Content
- **Engine Rules:** Uses 100% viewport height (`100dvh`), safe-area insets, and zero page scrolling.
- **Phone Portrait (360px – 430px):**
  - **$N = 1$:** Fullscreen local camera preview.
  - **$N = 2$:** Remote video fills 100% screen + local user sits in a small, draggable Picture-in-Picture (PiP) card that snaps to screen corners. Tapping the PiP swaps main and inset streams.
  - **$N = 3$:** Row 1 = 1 wide full-width tile; Row 2 = 2 side-by-side tiles.
  - **$N = 4$:** Symmetrical 2×2 grid.
  - **$N = 5$:** Rows of 2 / 2 / 1 (the 5th tile is dynamically centered using CSS grid column offsets).
  - **$N = 6$:** 2 columns × 3 rows (hard cap).
- **Laptop / Desktop (1024px – 1920px):**
  - **$N = 2$:** 50/50 side-by-side split.
  - **$N = 3$:** 2 tiles on top, 1 centered below (or 3-in-a-row on ultrawide).
  - **$N = 4$:** Balanced 2×2 grid.
  - **$N = 5$:** 3 tiles on top, 2 centered below.
  - **$N = 6$:** 3 columns × 2 rows (16:9 cinematic aspect).
  - **Collapsible Sidebar:** Chat opens as an overlay on mobile or an integrated sidebar on desktop, with the video grid dynamically re-flowing to the remaining width.

### Speaker Notes
> *"One of our greatest achievements in this project is the UI Grid Layout Engine, modeled after WhatsApp and imo. In mobile portrait mode with 2 people, we don't divide the screen in half — we give the remote person the full display and place your own face in a draggable, corner-snapping Picture-in-Picture window. If a 3rd person joins, it smoothly animates into a top single tile and two lower tiles. With 5 people, the last tile is mathematically centered. And the 7th person is greeted with a polite 'Room is full' notice to protect everyone's connection quality."*

---

## Slide 8: Group Performance Engineering (Mesh Bandwidth Math)

### Visual Layout
- Mathematical graph showing upload scaling before and after Peerly's dynamic profile stepping.

### Slide Content
- **The Mesh Math Problem:**
  - Every peer connects to every other peer: Total room connections = $N(N-1)$.
  - Individual upload streams = $N-1$ streams.
  - At 6 peers, each device must simultaneously encode and upload 5 video streams!

### Dynamic Quality Adaptation Table:

| Room Size ($N$) | Connections / Peer | Unmanaged Mesh Load | **Peerly Dynamic Profile** | Resolution & Bitrate | Framerate Cap |
|---|---|---|---|---|---|
| **2 Peers (1:1)** | 1 Upload | 1.5 Mbps | **Full HD / 720p** | 1280×720 @ 1500 kbps | 30 fps |
| **3–4 Peers** | 2–3 Uploads | 4.5 Mbps | **Standard / 480p** | 854×480 @ 600 kbps | 24 fps |
| **5–6 Peers** | 4–5 Uploads | **7.5 Mbps (Crashes 4G)** | **Compact / 360p** | **640×360 @ 350 kbps** | **20 fps** |

- **How it Works:** Peerly monitors participant count in real time. As new peers join, the frontend calls `RTCRtpSender.setParameters()` on existing video senders to scale down resolution (`scaleResolutionDownBy: 2.0`) and limit bitrate. Total upload stays under **1.75 Mbps**, enabling smooth calls even on modest mobile networks.

### Speaker Notes
> *"Here is the engineering problem that defeats most student WebRTC projects: in a mesh call of 6 people, every participant must upload their video 5 separate times. At full 720p, that demands 7.5 megabits per second of continuous upload — something standard mobile data simply cannot sustain. To solve this, Peerly implements dynamic sender constraint adaptation. When the room grows to 5 or 6 participants, Peerly calls the browser's WebRTC sender API to step down resolution to 360p and cap bitrate at 350 kbps. Total device upload is slashed from 7.5 Mbps down to just 1.75 Mbps, keeping the call completely stable."*

---

## Slide 9: Comprehensive Testing & Quality Verification

### Visual Layout
- Test pyramid infographic showing unit, integration, visual, and Playwright end-to-end tests.

### Slide Content
- **86 Out of 86 Automated Tests Passing (100% Pass Rate):**
  - **Frontend Unit Tests (29 Tests - Node.js Runner):** Verified layout calculations, viewport detection, strength validators, and bandwidth profiles with **93.6% line coverage**.
  - **Backend REST API Tests (33 Tests - Supertest):** Verified authentication, token refresh rotation, NoSQL injection resistance, and contact management.
  - **Socket.IO Signaling Tests (15 Tests):** Verified multi-client room join/leave, batched ICE candidate relay, and disconnect grace period handling.
  - **Visual Regression Tests (6 Viewports - Playwright):** Verified pixel-perfect rendering with zero vertical/horizontal overflow across 360px, 390px, 844px, 768px, 1366px, and 1920px viewports.
  - **Playwright E2E Mesh Tests (3 Multi-Context Scenarios):** Full 6-peer sequential join $\rightarrow$ 7th peer rejection $\rightarrow$ 6-peer sequential departure, mute/camera propagation, and in-call chat.

### Speaker Notes
> *"To ensure Peerly is enterprise-grade, we subjected it to rigorous multi-tier automated testing. We developed a comprehensive test harness that includes Playwright end-to-end tests with synthetic virtual cameras and microphones. We simulated 6 automated browser instances simultaneously joining a call, verified bidirectional audio/video flow, verified that the 7th peer is gracefully blocked, tested audio mute propagation, and asserted visual responsiveness across 6 device viewports. All 86 tests pass cleanly with 93.6% line coverage."*

---

## Slide 10: Conclusion & Future Roadmap

### Visual Layout
- Summary checkmarks on left; Future Scope cards on right; Closing thank-you badge.

### Slide Content
- **Project Achievements:**
  - Successfully engineered a serverless, privacy-preserving, peer-to-peer WebRTC video calling platform.
  - Delivered a responsive, WhatsApp-style dynamic video grid for 1 to 6 participants.
  - Solved mesh bandwidth saturation through adaptive sender parameters.
  - Built an installable, lightweight Progressive Web App (PWA) with instant guest access.
- **Future Roadmap:**
  - **Coturn TURN Relay Integration:** To guarantee 99.9% traversal even through strict corporate symmetric NATs.
  - **Hybrid SFU Mode:** Introduce an optional Selective Forwarding Unit (SFU) mode for large lecture halls (20+ students).
  - **AI Meeting Summaries:** In-browser transcription and AI-generated meeting summaries.

```text
========================================================================================
                                     THANK YOU!
                             QUESTIONS & ANSWERS (Q&A)

                Rajarshi Rananjaya Sinh Institute of Management and Technology
                                   Mini Project 2026
========================================================================================
```

### Speaker Notes
> *"In conclusion, Peerly proves that by leveraging modern WebRTC standards and smart frontend engineering, we can deliver high-quality, private, and responsive group video calling without exorbitant cloud server expenses. I would like to express my sincere gratitude to my project guide, Mr. Manish Kumar Sir, for his invaluable guidance and encouragement throughout this project, and to our department at RRSIMT for providing the resources to bring this idea to life. Thank you, and I am now open to your questions."*

---
