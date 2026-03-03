import { test, expect } from '@playwright/test';

test('Two browsers connect and see each other', async ({ browser }) => {
  const context1 = await browser.newContext();
  const context2 = await browser.newContext();
  const page1 = await context1.newPage();
  const page2 = await context2.newPage();

  // Both pages load and initialize
  await page1.goto('/');
  await page2.goto('/');

  await page1.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });
  await page2.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });

  // Wait for network connections
  await page1.waitForFunction(() => (window as any).netClient?.connected === true, null, { timeout: 5000 });
  await page2.waitForFunction(() => (window as any).netClient?.connected === true, null, { timeout: 5000 });

  // Both should have a valid player net ID
  const netId1 = await page1.evaluate(() => (window as any).netClient.playerNetId);
  const netId2 = await page2.evaluate(() => (window as any).netClient.playerNetId);

  expect(netId1).toBeGreaterThan(0);
  expect(netId2).toBeGreaterThan(0);
  expect(netId1).not.toBe(netId2);

  // Wait a bit for entity spawns to propagate
  await page1.waitForTimeout(500);

  // Both pages should have more entities than just the store
  const count1 = await page1.evaluate(() => (window as any).world.getEntityCount());
  const count2 = await page2.evaluate(() => (window as any).world.getEntityCount());

  // Each should have store entities + at least 1 remote player
  expect(count1).toBeGreaterThan(400);
  expect(count2).toBeGreaterThan(400);

  await context1.close();
  await context2.close();
});
