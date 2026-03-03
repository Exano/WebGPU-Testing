/**
 * Dev server: bundles main.ts on-the-fly, serves HTML, live reload WS, game WS
 */
import { watch } from 'fs';
import { join } from 'path';
import { GameServer } from './server/GameServer';
import { WS_GAME_PATH } from './shared/constants';

const PORT = 3000;
const SRC_DIR = join(import.meta.dir);
const liveReloadClients = new Set<any>();

// File watcher for live reload
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
watch(SRC_DIR, { recursive: true }, (_event, filename) => {
  if (!filename || filename.includes('node_modules')) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    for (const ws of liveReloadClients) {
      try { ws.send('reload'); } catch {}
    }
  }, 100);
});

// Bundle cache
let bundleCache: { code: string; time: number } | null = null;

async function bundleMain(): Promise<string> {
  const now = Date.now();
  if (bundleCache && now - bundleCache.time < 500) return bundleCache.code;

  const result = await Bun.build({
    entrypoints: [join(SRC_DIR, 'main.ts')],
    bundle: true,
    minify: false,
    sourcemap: 'inline',
    target: 'browser',
    format: 'esm',
    define: {
      'process.env.NODE_ENV': '"development"',
    },
  });

  if (!result.success) {
    const errors = result.logs.map(l => l.message).join('\n');
    console.error('[Build Error]', errors);
    return `document.getElementById('status').textContent = "Build Error: ${errors.replace(/"/g, '\\"').replace(/\n/g, '\\n')}";`;
  }

  const code = await result.outputs[0].text();
  bundleCache = { code, time: now };
  return code;
}

const indexHtml = await Bun.file(join(SRC_DIR, 'index.html')).text();

// Start game server
const gameServer = new GameServer();
gameServer.start();

// @ts-expect-error - Bun types mismatch with websocket config
const server = Bun.serve({
  port: PORT,

  async fetch(req, server): Promise<Response> {
    const url = new URL(req.url);
    const pathname = url.pathname;

    // Game WS upgrade
    if (pathname === WS_GAME_PATH) {
      const upgraded = server.upgrade(req, { data: { type: 'game' } });
      if (upgraded) return new Response(null, { status: 101 });
      return new Response('WebSocket upgrade failed', { status: 400 });
    }

    // Live reload WS upgrade
    if (pathname === '/__live_reload') {
      const upgraded = server.upgrade(req, { data: { type: 'reload' } });
      if (upgraded) return new Response(null, { status: 101 });
      return new Response('WebSocket upgrade failed', { status: 400 });
    }

    // Serve bundled JS
    if (pathname === '/main.js') {
      const code = await bundleMain();
      return new Response(code, {
        headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-cache' },
      });
    }

    // Serve UI CSS
    if (pathname === '/ui.css') {
      const css = await Bun.file(join(SRC_DIR, 'ui/styles/ui.css')).text();
      return new Response(css, {
        headers: { 'Content-Type': 'text/css', 'Cache-Control': 'no-cache' },
      });
    }

    return new Response(indexHtml, {
      headers: { 'Content-Type': 'text/html' },
    });
  },

  websocket: {
    open(ws: any) {
      if (ws.data?.type === 'reload') {
        liveReloadClients.add(ws);
      } else if (ws.data?.type === 'game') {
        gameServer.handleOpen(ws);
      }
    },
    close(ws: any) {
      if (ws.data?.type === 'reload') {
        liveReloadClients.delete(ws);
      } else if (ws.data?.type === 'game') {
        gameServer.handleClose(ws);
      }
    },
    message(ws: any, message: any) {
      if (ws.data?.type === 'game') {
        let data: ArrayBuffer;
        if (message instanceof ArrayBuffer) {
          data = message;
        } else if (ArrayBuffer.isView(message)) {
          // Bun sends Buffer which is a Uint8Array view - copy to new ArrayBuffer
          const view = message as Uint8Array;
          data = view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
        } else {
          return;
        }
        gameServer.handleMessage(ws, data);
      }
    },
  },
});

console.log(`[Server] http://localhost:${PORT}`);
