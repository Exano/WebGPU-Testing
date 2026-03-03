import { test, expect } from '@playwright/test';

test('No shader/WGSL warnings in console', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Warning') && text.includes('WGSL')) {
      warnings.push(text);
    }
    if (text.includes('[WGSL') && text.includes('Error')) {
      warnings.push(text);
    }
  });

  await page.goto('/');
  await page.waitForFunction(() => (window as any).engine?.ready === true, null, { timeout: 10000 });

  // Wait for shader compilation
  await page.waitForTimeout(1000);

  expect(warnings).toHaveLength(0);
});
