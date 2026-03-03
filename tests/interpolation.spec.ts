/**
 * Interpolation Test - Verify smooth, full-speed movement for local and remote entities
 *
 * Detects:
 * - Rubber-banding: direction reversals in position deltas
 * - Speed dampening: movement rate significantly below expected speed
 * - Teleporting: large per-frame jumps in remote entity positions
 */
import { test, expect } from '@playwright/test';

test.describe('Interpolation Quality', () => {

  test('Local player moves at expected speed without rubber-banding', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });
    await page.waitForFunction(() => (window as any).netClient?.connected, null, { timeout: 5000 });

    // Let things settle
    await page.waitForTimeout(200);

    // Hold W to move forward for 2 seconds, sampling position every frame
    await page.keyboard.down('KeyW');

    const result = await page.evaluate(async () => {
      const positions: { x: number; z: number; t: number }[] = [];
      const world = (window as any).world;
      const player = (window as any).player;

      return new Promise<typeof positions>((resolve) => {
        let count = 0;
        function sample() {
          const idx = world.getIndex(player.entity);
          positions.push({
            x: world.position.x[idx],
            z: world.position.z[idx],
            t: performance.now(),
          });
          count++;
          if (count < 120) {
            requestAnimationFrame(sample);
          } else {
            resolve(positions);
          }
        }
        requestAnimationFrame(sample);
      });
    });

    await page.keyboard.up('KeyW');

    // Analyze movement
    const totalTime = (result[result.length - 1].t - result[0].t) / 1000; // seconds
    const totalDist = Math.abs(result[result.length - 1].z - result[0].z);
    const measuredSpeed = totalDist / totalTime;
    const expectedSpeed = 5.0; // PLAYER_SPEED from constants

    // Count direction reversals
    let reversals = 0;
    let lastDelta = 0;
    for (let i = 1; i < result.length; i++) {
      const dz = result[i].z - result[i - 1].z;
      if (i > 2 && lastDelta !== 0 && dz !== 0) {
        if ((lastDelta > 0 && dz < 0) || (lastDelta < 0 && dz > 0)) {
          reversals++;
        }
      }
      if (dz !== 0) lastDelta = dz;
    }

    const reversalRate = reversals / (result.length - 1);
    console.log(`Local: speed=${measuredSpeed.toFixed(2)}/${expectedSpeed} u/s, reversals=${reversals} (${(reversalRate * 100).toFixed(1)}%), dist=${totalDist.toFixed(2)}, time=${totalTime.toFixed(2)}s`);

    // Must move at least 70% of expected speed (allows camera angle variance)
    expect(measuredSpeed).toBeGreaterThan(expectedSpeed * 0.70);

    // Less than 5% direction reversals
    expect(reversalRate).toBeLessThan(0.05);
  });

  test('Remote entity interpolates smoothly without teleporting', async ({ browser }) => {
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    const page1 = await ctx1.newPage();
    const page2 = await ctx2.newPage();

    await page1.goto('http://localhost:3000');
    await page2.goto('http://localhost:3000');

    await page1.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });
    await page2.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });
    await page1.waitForFunction(() => (window as any).netClient?.connected, null, { timeout: 5000 });
    await page2.waitForFunction(() => (window as any).netClient?.connected, null, { timeout: 5000 });

    // Wait for entity sync
    await page1.waitForTimeout(500);

    const p2NetId = await page2.evaluate(() => (window as any).netClient.playerNetId);

    // Player2 moves forward steadily
    await page2.keyboard.down('KeyW');
    await page1.waitForTimeout(300); // Let movement propagate

    // Sample player2's position as seen by page1
    const remoteSamples = await page1.evaluate(async (targetNetId: number) => {
      const positions: { x: number; z: number; t: number }[] = [];
      const world = (window as any).world;

      function findEntityIdx(): number {
        for (let i = 0; i < 1000; i++) {
          if (world.networkId && world.networkId.netId[i] === targetNetId) {
            return i;
          }
        }
        return -1;
      }

      return new Promise<typeof positions>((resolve) => {
        let count = 0;
        function sample() {
          const idx = findEntityIdx();
          if (idx >= 0) {
            positions.push({
              x: world.position.x[idx],
              z: world.position.z[idx],
              t: performance.now(),
            });
          }
          count++;
          if (count < 120) {
            requestAnimationFrame(sample);
          } else {
            resolve(positions);
          }
        }
        requestAnimationFrame(sample);
      });
    }, p2NetId);

    await page2.keyboard.up('KeyW');

    // Analyze remote entity smoothness
    let maxJump = 0;
    let jumpCount = 0;
    let stationaryFrames = 0;
    const JUMP_THRESHOLD = 0.5; // Way above normal per-frame movement

    for (let i = 1; i < remoteSamples.length; i++) {
      const dx = remoteSamples[i].x - remoteSamples[i - 1].x;
      const dz = remoteSamples[i].z - remoteSamples[i - 1].z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > maxJump) maxJump = dist;
      if (dist > JUMP_THRESHOLD) jumpCount++;
      if (dist < 0.001) stationaryFrames++;
    }

    const totalRemoteMovement = Math.abs(
      remoteSamples[remoteSamples.length - 1].z - remoteSamples[0].z
    );
    const totalFrames = remoteSamples.length - 1;
    const stationaryRate = stationaryFrames / Math.max(1, totalFrames);
    const jumpRate = jumpCount / Math.max(1, totalFrames);

    console.log(`Remote: samples=${remoteSamples.length}, maxJump=${maxJump.toFixed(3)}, jumps=${jumpCount} (${(jumpRate * 100).toFixed(1)}%), stationary=${stationaryFrames} (${(stationaryRate * 100).toFixed(1)}%), totalMove=${totalRemoteMovement.toFixed(2)}`);

    // Remote entity should have moved
    expect(totalRemoteMovement).toBeGreaterThan(0.5);

    // Less than 10% frames should have large jumps (teleporting)
    expect(jumpRate).toBeLessThan(0.10);

    // Less than 50% frames should be fully stationary (stutter/freeze)
    expect(stationaryRate).toBeLessThan(0.50);

    await ctx1.close();
    await ctx2.close();
  });
});
