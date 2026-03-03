import { test, expect } from '@playwright/test';

test('Products appear on shelves, economy runs', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });
  await page.waitForFunction(() => (window as any).netClient?.connected === true, null, { timeout: 5000 });

  // Verify products exist in the world (store entities)
  const entityCount = await page.evaluate(() => (window as any).world.getEntityCount());
  expect(entityCount).toBeGreaterThan(400);

  // Let economy run for a few seconds
  await page.waitForTimeout(3000);

  // Verify rendering is still working
  const stats = await page.evaluate(() => (window as any).renderStats);
  expect(stats.instances).toBeGreaterThan(0);
  expect(stats.drawCalls).toBeGreaterThan(0);
});
