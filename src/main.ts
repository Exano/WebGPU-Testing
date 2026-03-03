/**
 * Client entry point - WebGPU init, ECS, store, player, networking, UI
 */
import { connectLiveReload } from './live-reload';
import { GPUContext } from './engine/gpu/GPUContext';
import { Renderer3D } from './engine/renderer/Renderer3D';
import { InputManager } from './engine/input/InputManager';
import { World } from './engine/ecs/World';
import { SystemRunner } from './engine/ecs/SystemRunner';
import { MovementSystem } from './engine/ecs/systems/MovementSystem';
import { RenderBridgeSystem } from './engine/ecs/systems/RenderBridgeSystem';
import { createStore } from './game/StoreLayout';
import { fillShelves } from './game/ProductFactory';
import { PlayerController } from './game/PlayerController';
import { NetworkClient } from './engine/network/NetworkClient';
import { NetworkSyncSystem } from './engine/network/NetworkSyncSystem';
import { UIManager } from './ui/UIManager';
import { HUDScreen } from './ui/screens/HUDScreen';
import { ContractScreen } from './ui/screens/ContractScreen';
import { FactoryMapScreen } from './ui/screens/FactoryMapScreen';
import { SupplyChainScreen } from './ui/screens/SupplyChainScreen';
import { InventoryScreen } from './ui/screens/InventoryScreen';
import { PricingScreen } from './ui/screens/PricingScreen';
import { ChatScreen } from './ui/screens/ChatScreen';
import { TradeScreen } from './ui/screens/TradeScreen';
import { PlayerListScreen } from './ui/screens/PlayerListScreen';
import { ChatSystem } from './engine/network/ChatSystem';
import { EconomyUI } from './game/EconomyUI';

const status = document.getElementById('status')!;
const canvas = document.getElementById('webgpu-canvas') as HTMLCanvasElement;

function setStatus(text: string, state: 'ready' | 'error' | '') {
  status.textContent = text;
  status.className = state;
}

async function init() {
  connectLiveReload();

  function resize() {
    canvas.width = window.innerWidth * devicePixelRatio;
    canvas.height = window.innerHeight * devicePixelRatio;
  }
  resize();
  window.addEventListener('resize', resize);

  if (!navigator.gpu) {
    setStatus('WebGPU not supported', 'error');
    return;
  }

  let gpu: GPUContext;
  try {
    gpu = await GPUContext.create({ canvas });
  } catch (e: any) {
    setStatus(`GPU Error: ${e.message}`, 'error');
    return;
  }

  const input = new InputManager(canvas);
  const renderer = new Renderer3D(gpu);
  const world = new World();
  const runner = new SystemRunner(60);

  runner.add(new MovementSystem());
  runner.add(new RenderBridgeSystem(renderer.boxes));

  // Build the store
  createStore(world);
  const productCount = fillShelves(world);

  // Spawn player at door
  const player = new PlayerController(world, 0, 12);
  renderer.camera.distance = 12;
  renderer.camera.pitch = 0.5;

  // Network
  const netClient = new NetworkClient();
  const netSync = new NetworkSyncSystem(netClient, world, () => netClient.playerNetId);
  netSync.setLocalPlayerEntity(player.entity);

  // Generate random player name
  const playerName = `Player${Math.floor(Math.random() * 9999)}`;
  netClient.connect(playerName);

  // UI System
  const ui = new UIManager();
  const economyUI = new EconomyUI();

  const hud = new HUDScreen();
  const contractScreen = new ContractScreen();
  const factoryScreen = new FactoryMapScreen();
  const supplyChainScreen = new SupplyChainScreen();
  const inventoryScreen = new InventoryScreen();
  const pricingScreen = new PricingScreen();
  const chatScreen = new ChatScreen();
  const tradeScreen = new TradeScreen();
  const playerListScreen = new PlayerListScreen();
  const chatSystem = new ChatSystem();
  let onlinePlayers: { clientId: number; name: string }[] = [];

  ui.register('hud', hud);
  ui.register('contracts', contractScreen, 'Tab');
  ui.register('factory', factoryScreen, 'KeyM');
  ui.register('inventory', inventoryScreen, 'KeyI');
  ui.register('pricing', pricingScreen, 'KeyP');
  ui.register('supply-chain', supplyChainScreen);
  ui.register('chat', chatScreen, 'Enter');
  ui.register('trade', tradeScreen);
  ui.register('players', playerListScreen, 'KeyL');

  // Listen for input active state from chat
  window.addEventListener('ui:input-active', ((e: CustomEvent) => {
    ui.setInputActive(e.detail);
  }) as EventListener);

  // Chat send handler - now sends via network
  chatScreen.setOnSend((message) => {
    chatSystem.send(netClient, message);
  });

  // Contract buy handler
  window.addEventListener('contract:buy', ((e: CustomEvent) => {
    const { resource, qty, price } = e.detail;
    hud.notify(`Contract: Buy ${qty}x resource #${resource} @ $${price}/u`);
  }) as EventListener);

  // Trade UI events
  window.addEventListener('trade:open', ((e: CustomEvent) => {
    const { clientId, name } = e.detail;
    tradeScreen.setTarget(clientId, name);
    tradeScreen.show();
  }) as EventListener);

  window.addEventListener('trade:offer', ((e: CustomEvent) => {
    hud.notify('Trade offer sent');
  }) as EventListener);

  window.addEventListener('trade:accept', ((e: CustomEvent) => {
    hud.notify('Trade accepted!');
  }) as EventListener);

  window.addEventListener('trade:decline', ((e: CustomEvent) => {
    hud.notify('Trade declined');
  }) as EventListener);

  // Expose for tests
  (window as any).engine = { gpu: true, adapter: true, ready: true };
  (window as any).renderStats = renderer.stats;
  (window as any).renderer = renderer;
  (window as any).world = world;
  (window as any).player = player;
  (window as any).netClient = netClient;
  (window as any).ui = ui;

  setStatus(`Ready - ${world.getEntityCount()} entities`, 'ready');

  let lastTime = 0;
  function frame(time: number) {
    const dt = lastTime === 0 ? 0.016 : (time - lastTime) / 1000;
    lastTime = time;

    player.update(Math.min(dt, 0.05), world, input, renderer.camera);

    // Send player input to server
    const idx = world.getIndex(player.entity);
    let mx = 0, mz = 0;
    if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) mz -= 1;
    if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) mz += 1;
    if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) mx -= 1;
    if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) mx += 1;
    const len = Math.sqrt(mx * mx + mz * mz);
    if (len > 0) { mx /= len; mz /= len; }

    // Transform to camera-relative
    const cam = renderer.camera;
    const camFx = -Math.sin(cam.yaw), camFz = -Math.cos(cam.yaw);
    const camRx = Math.cos(cam.yaw), camRz = -Math.sin(cam.yaw);
    netClient.moveX = mx * camRx + mz * camFx;
    netClient.moveZ = mx * camRz + mz * camFz;
    netClient.interact = input.isKeyDown('KeyE');

    // Process network events (also processes chat/trade/player list)
    const events = netClient.pollEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'chat':
          chatScreen.addMessage(ev.data.sender, ev.data.message);
          if (!chatScreen.isVisible()) {
            hud.notify(`${ev.data.sender}: ${ev.data.message}`);
          }
          break;
        case 'trade_offer':
          hud.notify(`Trade offer from player #${ev.data.fromId}`);
          break;
        case 'trade_accept':
          hud.notify('Trade completed!');
          break;
        case 'trade_decline':
          hud.notify('Trade declined');
          break;
        case 'player_list':
          onlinePlayers = ev.data;
          break;
        default:
          // spawn, destroy, delta, connected, disconnected handled by netSync
          break;
      }
    }
    // Re-push non-UI events for netSync to process
    for (const ev of events) {
      if (ev.type !== 'chat' && ev.type !== 'trade_offer' && ev.type !== 'trade_accept' && ev.type !== 'trade_decline' && ev.type !== 'player_list') {
        (netClient as any).eventQueue.push(ev);
      }
    }
    netSync.update();

    // Update UI with economy data
    ui.update({
      money: economyUI.data.money || 10000,
      gameTime: time / 1000,
      resources: economyUI.data.resources,
      products: economyUI.data.products,
      shelfStock: economyUI.data.shelfStock,
      prices: economyUI.data.prices,
      marketPrices: economyUI.data.marketPrices,
      onlinePlayers,
    });

    renderer.camera.update(input, gpu.aspect);
    input.resetDeltas();
    runner.update(dt, world);
    renderer.render(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init().catch(err => {
  console.error(err);
  setStatus(`Error: ${err.message}`, 'error');
});
