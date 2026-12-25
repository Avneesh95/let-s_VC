import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const BASE = 'http://localhost:5173';
const SHOT_DIR = path.resolve('tests/screenshots/duo');

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

async function joinAsGuest(page, roomCode, name) {
  await page.goto(`${BASE}/room/${roomCode}`);
  const nameInput = page.locator('input[placeholder*="name" i]');
  await nameInput.waitFor({ state: 'visible', timeout: 15000 });
  await nameInput.fill(name);
  await page.click('button[type="submit"]');
  await expect(page.locator('[data-testid="video-tile"]').first()).toBeVisible({ timeout: 15000 });
}

test.describe('2-Person Video Call: Camera Sync & Mobile/Laptop Responsiveness', () => {
  test.setTimeout(90000);

  test('Newly joined peer sees active remote camera (never false Camera off) & syncs toggle', async ({ browser }) => {
    const ctx1 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const ctx2 = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const p1 = await ctx1.newPage();
    const p2 = await ctx2.newPage();
    await p1.setViewportSize({ width: 390, height: 844 });
    await p2.setViewportSize({ width: 1366, height: 768 });

    await joinAsGuest(p1, 'DUOCAM1', 'MobilePeer');
    await joinAsGuest(p2, 'DUOCAM1', 'LaptopPeer');

    await expect(p1.locator('[data-testid="video-tile"]')).toHaveCount(2, { timeout: 15000 });
    await expect(p2.locator('[data-testid="video-tile"]')).toHaveCount(2, { timeout: 15000 });

    // Wait for both peers to decode remote video frames (videoWidth > 0)
    await p1.waitForFunction(() => {
      const vids = Array.from(document.querySelectorAll('video'));
      return vids.length === 2 && vids.every((v) => v.videoWidth > 0);
    }, { timeout: 15000 });
    await p2.waitForFunction(() => {
      const vids = Array.from(document.querySelectorAll('video'));
      return vids.length === 2 && vids.every((v) => v.videoWidth > 0);
    }, { timeout: 15000 });

    // Neither peer should see "Camera off"
    await expect(p1.locator('text=Camera off')).toHaveCount(0);
    await expect(p2.locator('text=Camera off')).toHaveCount(0);

    // Capture clean 2-peer screenshots on Mobile Portrait & Laptop Split
    await p1.screenshot({ path: path.join(SHOT_DIR, 'duo_mobile_portrait_390x844.png') });
    await p2.screenshot({ path: path.join(SHOT_DIR, 'duo_laptop_split_1366x768.png') });

    // Test Laptop PiP mode screenshot & toggle
    await p2.click('button[aria-label="Switch to Picture-in-Picture view"]');
    await expect(p2.locator('button[aria-label="Switch to side-by-side view"]')).toBeVisible();
    await p2.waitForFunction(() => {
      const vids = Array.from(document.querySelectorAll('video'));
      return vids.length === 2 && vids.every((v) => v.videoWidth > 0);
    }, { timeout: 5000 });
    const pipBox = await p2.locator('[data-testid="desktop-pip"]').boundingBox();
    expect(pipBox.width).toBeLessThan(300);
    expect(pipBox.x).toBeGreaterThan(900);
    await p2.screenshot({ path: path.join(SHOT_DIR, 'duo_laptop_pip_1366x768.png') });

    // Test Mobile Landscape & Tablet Portrait responsiveness (zero overflow)
    await p1.setViewportSize({ width: 844, height: 390 });
    await p1.waitForTimeout(200);
    await p1.screenshot({ path: path.join(SHOT_DIR, 'duo_mobile_landscape_844x390.png') });
    const landOverflow = await p1.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1 || document.documentElement.scrollHeight > window.innerHeight + 1
    );
    expect(landOverflow).toBe(false);

    await p1.setViewportSize({ width: 768, height: 1024 });
    await p1.waitForTimeout(200);
    await p1.screenshot({ path: path.join(SHOT_DIR, 'duo_tablet_portrait_768x1024.png') });

    // Real camera toggle propagation: Laptop turns camera off -> Mobile sees "Camera off"
    await p2.click('button[aria-label="Turn camera off"]');
    await expect(p1.locator('text=Camera off')).toBeVisible({ timeout: 5000 });
    await p2.click('button[aria-label="Turn camera on"]');
    await expect(p1.locator('text=Camera off')).toHaveCount(0, { timeout: 5000 });

    await ctx1.close();
    await ctx2.close();
  });
});
