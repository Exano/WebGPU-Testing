/**
 * Live reload WebSocket client - reconnects on disconnect
 */
export function connectLiveReload() {
  if (typeof window === 'undefined') return;

  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${location.host}/__live_reload`);

    ws.onmessage = (event) => {
      if (event.data === 'reload') {
        location.reload();
      }
    };

    ws.onclose = () => {
      ws = null;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 1000);
    };

    ws.onerror = () => {
      ws?.close();
    };
  }

  connect();
}
