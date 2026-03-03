import { test, expect } from '@playwright/test';

test('WebGPU initializes with zero errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  await page.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });

  const status = await page.locator('#status').textContent();
  expect(status).toContain('Ready');
  expect(errors.filter(e => e.includes('[WebGPU'))).toHaveLength(0);
});
