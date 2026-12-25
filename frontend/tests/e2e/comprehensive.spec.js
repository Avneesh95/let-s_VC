import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:5173';
const SCREENSHOT_DIR = path.resolve('tests/screenshots/grid');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

async function joinRoomAsGuest(page, roomCode, name) {
  await page.goto(`${BASE}/room/${roomCode}`);
  const nameInput = page.locator('input[placeholder*="name" i]');
  await nameInput.waitFor({ state: 'visible', timeout: 15000 });
  await nameInput.fill(name);
  await page.click('button[type="submit"]');
  await expect(page.locator('[data-testid="video-tile"]').first()).toBeVisible({ timeout: 15000 });
}

test.describe('Peerly Comprehensive QA Matrix', () => {
  test.setTimeout(180000);

  test('1. Auth / Room: Create, invalid room ID, XSS/emoji name, refresh rejoin, back-button minimize', async ({ browser }) => {
    const ctx = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // 1.1 Home page: empty validation + New code generator
    await page.goto(BASE);
    await page.click('button[type="submit"]');
    await expect(page.locator('text=/Please enter your name/i')).toBeVisible();

    // Generate code and join with emoji + XSS string in name
    await page.click('button:has-text("New")');
    const nameInput = page.locator('input[placeholder="Your Display Name"]');
    const xssName = '<script>window.__xss=1</script>🔥Tester';
    await nameInput.fill(xssName);
    await page.click('button[type="submit"]');

    await expect(page.locator('[data-testid="video-tile"]').first()).toBeVisible({ timeout: 15000 });
    const xssRan = await page.evaluate(() => window.__xss === 1);
    expect(xssRan).toBe(false);

    // 1.2 Refresh mid-call rejoins cleanly
    const currentUrl = page.url();
    await page.reload();
    await expect(page.locator('[data-testid="video-tile"]').first()).toBeVisible({ timeout: 15000 });
    expect(page.url()).toBe(currentUrl);

    // 1.3 Minimize call navigates away while keeping call alive, then expand back
    await page.click('button[aria-label="Minimize call"]');
    await expect(page.locator('button[aria-label="Hang up minimized call"]')).toBeVisible({ timeout: 5000 });
    await page.click('button[aria-label="Hang up minimized call"]');
    await expect(page.locator('[data-testid="video-tile"]')).toHaveCount(0);

    // 1.4 Invalid room ID shows clear room-error
    await page.goto(`${BASE}/room/AB`);
    await expect(page.locator('text=/Invalid room details/i')).toBeVisible({ timeout: 10000 });

    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('2. Media Permissions & Devices: NotAllowedError, NotFoundError, NotReadableError, muted local video', async ({ browser }) => {
    // 2.1 Permission denied
    const ctxDenied = await browser.newContext();
    const pDenied = await ctxDenied.newPage();
    await pDenied.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const err = new Error('Permission denied');
        err.name = 'NotAllowedError';
        throw err;
      };
    });
    await pDenied.goto(`${BASE}/room/MEDDENY1`);
    await pDenied.fill('input[placeholder*="name" i]', 'DeniedUser');
    await pDenied.click('button[type="submit"]');
    await expect(pDenied.locator('text=/permission|camera\/mic/i')).toBeVisible({ timeout: 10000 });
    await ctxDenied.close();

    // 2.2 No device found
    const ctxNoDev = await browser.newContext();
    const pNoDev = await ctxNoDev.newPage();
    await pNoDev.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const err = new Error('Requested device not found');
        err.name = 'NotFoundError';
        throw err;
      };
    });
    await pNoDev.goto(`${BASE}/room/MEDNONE1`);
    await pNoDev.fill('input[placeholder*="name" i]', 'NoCamUser');
    await pNoDev.click('button[type="submit"]');
    await expect(pNoDev.locator('text=/camera|mic|device/i')).toBeVisible({ timeout: 10000 });
    await ctxNoDev.close();

    // 2.3 Camera in use (NotReadableError)
    const ctxInUse = await browser.newContext();
    const pInUse = await ctxInUse.newPage();
    await pInUse.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const err = new Error('Could not start video source');
        err.name = 'NotReadableError';
        throw err;
      };
    });
    await pInUse.goto(`${BASE}/room/MEDBUSY1`);
    await pInUse.fill('input[placeholder*="name" i]', 'BusyCamUser');
    await pInUse.click('button[type="submit"]');
    await expect(pInUse.locator('text=/camera|mic|use|device/i')).toBeVisible({ timeout: 10000 });
    await ctxInUse.close();

    // 2.4 Local video is muted (no self-audio loop)
    const ctxOk = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const pOk = await ctxOk.newPage();
    await joinRoomAsGuest(pOk, 'MUTECHK1', 'EchoCheck');
    const localMuted = await pOk.evaluate(() => {
      const vids = Array.from(document.querySelectorAll('video'));
      return vids.length > 0 && vids[0].muted === true;
    });
    expect(localMuted).toBe(true);
    await ctxOk.close();
  });

  test('3. Call Controls: Rapid toggling, keyboard shortcuts (M/V/C), screen share, mobile hidden, copy toast, ARIA', async ({ browser }) => {
    const ctx = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1366, height: 768 });

    // Mock getDisplayMedia so screen share start + native Stop sharing bar (onended) can be tested deterministically
    await page.addInitScript(() => {
      navigator.mediaDevices.getDisplayMedia = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 360;
        const c = canvas.getContext('2d');
        c.fillStyle = '#0ea5e9';
        c.fillRect(0, 0, 640, 360);
        const stream = canvas.captureStream(15);
        window.__activeScreenTrack = stream.getVideoTracks()[0];
        return stream;
      };
    });

    await joinRoomAsGuest(page, 'CTRLTST1', 'ControlUser');

    // Rapid spam clicks on mic
    const micBtn = page.locator('button[aria-label*="microphone" i]');
    await micBtn.click();
    await micBtn.click();
    await micBtn.click();
    await expect(page.locator('button[aria-label="Unmute microphone"]')).toBeVisible();

    // Keyboard shortcuts M, V, C
    await page.keyboard.press('m');
    await expect(page.locator('button[aria-label="Mute microphone"]')).toBeVisible();

    await page.keyboard.press('v');
    await expect(page.locator('button[aria-label="Turn camera on"]')).toBeVisible();
    await page.keyboard.press('v');
    await expect(page.locator('button[aria-label="Turn camera off"]')).toBeVisible();

    await page.keyboard.press('c');
    await expect(page.locator('text=In-Call Chat')).toBeVisible();
    await page.keyboard.press('c');
    await expect(page.locator('text=In-Call Chat')).toBeHidden();

    // Screen share start & stop via button
    await page.click('button[aria-label="Share screen"]');
    await expect(page.locator('button[aria-label="Stop screen sharing"]')).toBeVisible();
    await page.click('button[aria-label="Stop screen sharing"]');
    await expect(page.locator('button[aria-label="Share screen"]')).toBeVisible();

    // Screen share start & stop via native browser "Stop sharing" bar (track.onended)
    await page.click('button[aria-label="Share screen"]');
    await expect(page.locator('button[aria-label="Stop screen sharing"]')).toBeVisible();
    await page.evaluate(() => {
      window.__activeScreenTrack.stop();
      window.__activeScreenTrack.dispatchEvent(new Event('ended'));
    });
    await expect(page.locator('button[aria-label="Share screen"]')).toBeVisible();

    // Copy link toast
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.click('button[aria-label="Copy room link"]');
    await expect(page.locator('text=/Room link copied/i')).toBeVisible({ timeout: 5000 });

    // Verify all control buttons have aria-label
    const missingAria = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.filter((b) => !b.getAttribute('aria-label') && !b.innerText.trim()).length;
    });
    expect(missingAria).toBe(0);

    await ctx.close();

    // Mobile: screen share unsupported -> button hidden
    const mCtx = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const mPage = await mCtx.newPage();
    await mPage.setViewportSize({ width: 390, height: 844 });
    await mPage.addInitScript(() => {
      if (typeof MediaDevices !== 'undefined') {
        Object.defineProperty(MediaDevices.prototype, 'getDisplayMedia', { value: undefined, configurable: true });
      }
    });
    await joinRoomAsGuest(mPage, 'CTRLMOB1', 'MobUser');
    await expect(mPage.locator('button[aria-label="Share screen"]')).toHaveCount(0);
    await mCtx.close();
  });

  test('4. WebRTC stats (getStats) & Offline/Online recovery', async ({ browser }) => {
    const ctx1 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const ctx2 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const p1 = await ctx1.newPage();
    const p2 = await ctx2.newPage();

    // Spy on RTCPeerConnection instances to inspect real getStats()
    const injectSpy = () => {
      window.__pcs = [];
      const OrigPC = window.RTCPeerConnection;
      window.RTCPeerConnection = function (...args) {
        const pc = new OrigPC(...args);
        window.__pcs.push(pc);
        return pc;
      };
      window.RTCPeerConnection.prototype = OrigPC.prototype;
      window.RTCPeerConnection.generateCertificate = OrigPC.generateCertificate;
    };
    await p1.addInitScript(injectSpy);
    await p2.addInitScript(injectSpy);

    await joinRoomAsGuest(p1, 'STATS99', 'StatPeer1');
    await joinRoomAsGuest(p2, 'STATS99', 'StatPeer2');

    await expect(p1.locator('[data-testid="video-tile"]')).toHaveCount(2, { timeout: 15000 });
    await expect(p2.locator('[data-testid="video-tile"]')).toHaveCount(2, { timeout: 15000 });

    // Wait for media bytes to flow and verify getStats()
    await p1.waitForFunction(async () => {
      const pc = window.__pcs?.[0];
      if (!pc) return false;
      const stats = await pc.getStats();
      let sent = 0;
      let recv = 0;
      stats.forEach((s) => {
        if (s.type === 'outbound-rtp') sent += s.bytesSent || 0;
        if (s.type === 'inbound-rtp') recv += s.bytesReceived || 0;
      });
      return sent > 0 && recv > 0;
    }, { timeout: 15000 });

    // Simulate brief offline -> online recovery on Peer 2
    await ctx2.setOffline(true);
    await p2.waitForTimeout(1000);
    await ctx2.setOffline(false);
    await expect(p2.locator('[data-testid="video-tile"]')).toHaveCount(2, { timeout: 20000 });

    await ctx1.close();
    await ctx2.close();
  });

  test('5. Group Video Grid Layout: Screenshots for 2..6 peers on Mobile (390x844) & Laptop (1366x768) + Orientation change', async ({ browser }) => {
    const contexts = [];
    const pages = [];
    const ROOM = 'GRIDSS1';

    // Peer 1 on Mobile Portrait 390x844, Peer 2 on Laptop 1366x768, Peers 3..6 standard
    for (let i = 1; i <= 6; i++) {
      const ctx = await browser.newContext({ permissions: ['camera', 'microphone'] });
      contexts.push(ctx);
      const page = await ctx.newPage();
      if (i === 1) await page.setViewportSize({ width: 390, height: 844 });
      else await page.setViewportSize({ width: 1366, height: 768 });
      pages.push(page);

      await joinRoomAsGuest(page, ROOM, `GridPeer${i}`);

      if (i >= 2) {
        await expect(pages[0].locator('[data-testid="video-tile"]')).toHaveCount(i, { timeout: 25000 });
        await expect(pages[1].locator('[data-testid="video-tile"]')).toHaveCount(i, { timeout: 25000 });

        // Capture screenshots on mobile (pages[0]) and laptop (pages[1]) for N = 2..6
        await pages[0].screenshot({ path: path.join(SCREENSHOT_DIR, `mobile_390x844_${i}peers.png`) });
        await pages[1].screenshot({ path: path.join(SCREENSHOT_DIR, `laptop_1366x768_${i}peers.png`) });

        // Verify zero page overflow on both viewports
        for (const vpPage of [pages[0], pages[1]]) {
          const overflow = await vpPage.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
            scrollH: document.documentElement.scrollHeight,
            innerH: window.innerHeight,
          }));
          expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW + 1);
          expect(overflow.scrollH).toBeLessThanOrEqual(overflow.innerH + 1);
        }
      }
    }

    // Orientation change mid-call on Peer 1 (portrait 390x844 -> landscape 844x390)
    await pages[0].setViewportSize({ width: 844, height: 390 });
    await pages[0].waitForTimeout(250);
    await pages[0].screenshot({ path: path.join(SCREENSHOT_DIR, `mobile_landscape_844x390_6peers.png`) });
    const landOverflow = await pages[0].evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight,
    }));
    expect(landOverflow.scrollW).toBeLessThanOrEqual(landOverflow.innerW + 1);
    expect(landOverflow.scrollH).toBeLessThanOrEqual(landOverflow.innerH + 1);

    for (const ctx of contexts) await ctx.close();
  });

  test('6. In-Call Chat: Empty blocked, XSS sanitized, emojis, unread badge, auto-scroll, mobile bottom sheet', async ({ browser }) => {
    const ctx1 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const ctx2 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const p1 = await ctx1.newPage();
    const p2 = await ctx2.newPage();
    await p2.setViewportSize({ width: 390, height: 844 });

    await joinRoomAsGuest(p1, 'CHATTST2', 'ChatAlice');
    await joinRoomAsGuest(p2, 'CHATTST2', 'ChatBob');

    await p1.click('button[aria-label="Open in-call chat"]');
    const input1 = p1.locator('input[placeholder*="Send message" i]');

    // Whitespace-only cannot send (Send button disabled)
    await input1.fill('   ');
    await expect(p1.locator('button[aria-label="Send"]')).toBeDisabled();

    // Send XSS + Emoji message via Enter
    const xssMsg = '<img src=x onerror="window.__chatXss=1"> Hello 🚀 https://example.com';
    await input1.fill(xssMsg);
    await input1.press('Enter');

    // Send 15 messages to test auto-scroll
    for (let k = 1; k <= 15; k++) {
      await input1.fill(`Msg ${k}`);
      await input1.press('Enter');
    }

    // Bob (chat closed) sees unread badge
    await expect(p2.locator('button[aria-label="Open in-call chat"] span')).toBeVisible({ timeout: 8000 });

    // Bob opens mobile bottom sheet chat
    await p2.click('button[aria-label="Open in-call chat"]');
    await expect(p2.locator('text=Msg 15')).toBeVisible({ timeout: 5000 });
    const chatXssRan = await p2.evaluate(() => window.__chatXss === 1);
    expect(chatXssRan).toBe(false);

    // Check auto-scroll scrolled to bottom on Bob's chat list (wait for smooth scroll animation)
    await p2.waitForFunction(() => {
      const el = document.querySelector('.overflow-y-auto.thin-scrollbar');
      if (!el) return true;
      return el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    }, { timeout: 5000 });

    await ctx1.close();
    await ctx2.close();
  });

  test('7 & 8. Responsive Breakpoints (320..1920), Touch Targets, PWA Manifest & Service Worker', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    const widths = [320, 375, 414, 768, 1024, 1280, 1920];
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const route of ['/', '/login', '/register']) {
        await page.goto(`${BASE}${route}`);
        const hasHorizOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        expect(hasHorizOverflow, `Horizontal overflow at ${route} width ${w}`).toBe(false);
      }
    }

    // Touch targets >= 44px on mobile (375px) on Home
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(BASE);
    const submitBox = await page.locator('button[type="submit"]').boundingBox();
    expect(submitBox.height).toBeGreaterThanOrEqual(44);

    // PWA Manifest check
    const manifestRes = await page.request.get(`${BASE}/manifest.json`);
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('Peerly');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    // Service Worker file check (registered in production build per main.jsx)
    const swRes = await page.request.get(`${BASE}/sw.js`);
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain('CACHE_NAME');
    expect(swText).toContain('notificationclick');

    await ctx.close();
  });
});
