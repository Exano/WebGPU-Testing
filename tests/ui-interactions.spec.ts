/**
 * UI Interactions Test - Headed: Open screens, verify state
 */
import { test, expect } from '@playwright/test';

test.describe('UI System', () => {
  test('HUD is visible on load', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const hud = page.locator('#hud');
    await expect(hud).toBeVisible();
    await expect(hud).toContainText('$');
  });

  test('Toggle contract screen with Tab key', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const contractScreen = page.locator('#contract-screen');
    await expect(contractScreen).toBeHidden();

    // Press Tab to open
    await page.keyboard.press('Tab');
    await expect(contractScreen).toBeVisible();
    await expect(contractScreen).toContainText('Contracts');

    // Press Tab again to close
    await page.keyboard.press('Tab');
    await expect(contractScreen).toBeHidden();
  });

  test('Toggle inventory screen with I key', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const invScreen = page.locator('#inventory-screen');
    await expect(invScreen).toBeHidden();

    await page.keyboard.press('i');
    await expect(invScreen).toBeVisible();
    await expect(invScreen).toContainText('Inventory');

    await page.keyboard.press('i');
    await expect(invScreen).toBeHidden();
  });

  test('Toggle factory screen with M key', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const factoryScreen = page.locator('#factory-screen');
    await expect(factoryScreen).toBeHidden();

    await page.keyboard.press('m');
    await expect(factoryScreen).toBeVisible();
    await expect(factoryScreen).toContainText('Factories');

    await page.keyboard.press('m');
    await expect(factoryScreen).toBeHidden();
  });

  test('Toggle pricing screen with P key', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const pricingScreen = page.locator('#pricing-screen');
    await expect(pricingScreen).toBeHidden();

    await page.keyboard.press('p');
    await expect(pricingScreen).toBeVisible();
    await expect(pricingScreen).toContainText('Pricing');

    await page.keyboard.press('p');
    await expect(pricingScreen).toBeHidden();
  });

  test('Chat screen opens with Enter, captures input', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    const chatScreen = page.locator('#chat-screen');
    await expect(chatScreen).toBeHidden();

    // Open chat
    await page.keyboard.press('Enter');
    await expect(chatScreen).toBeVisible();

    // Type a message - input should be focused
    const chatInput = page.locator('#chat-input');
    await expect(chatInput).toBeFocused();
    await chatInput.fill('Hello world');
    await chatInput.press('Enter');

    // Message should appear in chat
    await expect(chatScreen).toContainText('Hello world');
  });

  test('Close button hides screens', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    // Open inventory
    await page.keyboard.press('i');
    const invScreen = page.locator('#inventory-screen');
    await expect(invScreen).toBeVisible();

    // Click close button
    await invScreen.locator('[data-close]').click();
    await expect(invScreen).toBeHidden();
  });

  test('UI CSS loads correctly', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

    // Verify CSS loaded by checking a styled element
    const styleSheets = await page.evaluate(() => {
      return Array.from(document.styleSheets).map(s => s.href).filter(Boolean);
    });
    expect(styleSheets.some(s => s?.includes('ui.css'))).toBe(true);
  });
});
