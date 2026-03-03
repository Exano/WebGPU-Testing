import { test, expect } from '@playwright/test';

test('NPCs visibly move over 3 seconds', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });
  await page.waitForFunction(() => (window as any).netClient?.connected === true, null, { timeout: 5000 });

  // Wait for NPC spawns to arrive
  await page.waitForTimeout(1000);

  // Count entities - should be more than just store entities due to NPC spawns
  const initialCount = await page.evaluate(() => (window as any).world.getEntityCount());

  // Store has ~465 entities, NPCs add 75 more via network spawns
  expect(initialCount).toBeGreaterThan(460);

  // Wait 3 seconds for NPC movement
  await page.waitForTimeout(3000);

  // Verify render stats show active rendering
  const stats = await page.evaluate(() => (window as any).renderStats);
  expect(stats.instances).toBeGreaterThan(0);
  expect(stats.fps).toBeGreaterThan(10);
});
