/**
 * Trade Test - Headed: Two clients connect, see each other, and chat
 */
import { test, expect } from '@playwright/test';

test('Two clients connect, see player list, and exchange chat messages', async ({ browser }) => {
  // Create two separate browser contexts
  const context1 = await browser.newContext();
  const context2 = await browser.newContext();
  const page1 = await context1.newPage();
  const page2 = await context2.newPage();

  // Navigate both to the app
  await page1.goto('http://localhost:3000');
  await page2.goto('http://localhost:3000');

  // Wait for both to be ready
  await page1.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });
  await page2.waitForFunction(() => (window as any).engine?.ready, null, { timeout: 10000 });

  // Wait for network connections to establish
  await page1.waitForFunction(() => (window as any).netClient?.connected, null, { timeout: 5000 });
  await page2.waitForFunction(() => (window as any).netClient?.connected, null, { timeout: 5000 });

  // Verify both have different player IDs
  const id1 = await page1.evaluate(() => (window as any).netClient.playerId);
  const id2 = await page2.evaluate(() => (window as any).netClient.playerId);
  expect(id1).not.toBe(id2);

  // Wait for player list to propagate (20Hz network tick)
  await page1.waitForTimeout(200);

  // Open player list on page1 (press L)
  await page1.keyboard.press('l');
  const playerListScreen = page1.locator('#player-list-screen');
  await expect(playerListScreen).toBeVisible();

  // Open chat on page1 and send a message
  await page1.keyboard.press('Escape'); // close player list first
  await page1.keyboard.press('Enter');
  const chatScreen1 = page1.locator('#chat-screen');
  await expect(chatScreen1).toBeVisible();

  const chatInput1 = page1.locator('#chat-input');
  await chatInput1.fill('Hello from player 1!');
  await chatInput1.press('Enter');

  // Wait for message to propagate
  await page2.waitForTimeout(300);

  // Open chat on page2 to see received messages
  await page2.keyboard.press('Enter');
  const chatScreen2 = page2.locator('#chat-screen');
  await expect(chatScreen2).toBeVisible();
  await expect(chatScreen2).toContainText('Hello from player 1!');

  // Send a response from page2
  const chatInput2 = page2.locator('#chat-input');
  await chatInput2.fill('Hello back from player 2!');
  await chatInput2.press('Enter');

  // Wait for message to propagate
  await page1.waitForTimeout(300);

  // Verify page1 received the response
  await expect(chatScreen1).toContainText('Hello back from player 2!');

  await context1.close();
  await context2.close();
});
