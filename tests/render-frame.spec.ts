import { test, expect } from '@playwright/test';

test('Canvas renders content with draw calls', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });

  // Wait a few frames for rendering
  await page.waitForTimeout(500);

  const stats = await page.evaluate(() => (window as any).renderStats);
  expect(stats).toBeTruthy();
  expect(stats.drawCalls).toBeGreaterThan(0);
  expect(stats.instances).toBeGreaterThan(0);
});
