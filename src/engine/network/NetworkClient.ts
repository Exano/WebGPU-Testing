/**
 * NetworkClient - Binary WS client, sends PlayerInput @ 20Hz
 */

import { MessageCodec } from '../../shared/MessageCodec';
import { MessageType, HEADER_SIZE } from '../../shared/protocol';
import { NET_SEND_MS, WS_GAME_PATH } from '../../shared/constants';
import { TradeCodec } from '../../server/trading/TradeProtocol';

export interface NetworkEvent {
  type: 'connected' | 'spawn' | 'destroy' | 'delta' | 'disconnected' | 'chat' | 'trade_offer' | 'trade_accept' | 'trade_decline' | 'player_list';
  data?: any;
}

export class NetworkClient {
  private ws: WebSocket | null = null;
  private codec = new MessageCodec();
  private sendInterval: ReturnType<typeof setInterval> | null = null;
  private eventQueue: NetworkEvent[] = [];

  playerId = 0;
  playerNetId = 0;
  connected = false;

  // Current input state (set externally)
  moveX = 0;
  moveZ = 0;
  interact = false;

  connect(name: string): void {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${protocol}//${location.host}${WS_GAME_PATH}`);
    this.ws.binaryType = 'arraybuffer';

    this.ws.onopen = () => {
      this.ws!.send(this.codec.encodeConnect(name));

      // Start sending input at 20Hz
      this.sendInterval = setInterval(() => {
        if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(this.codec.encodePlayerInput(this.moveX, this.moveZ, this.interact));
        }
      }, NET_SEND_MS);
    };

    this.ws.onmessage = (event) => {
      this.handleMessage(event.data as ArrayBuffer);
    };

    this.ws.onclose = () => {
      this.connected = false;
      if (this.sendInterval) clearInterval(this.sendInterval);
      this.eventQueue.push({ type: 'disconnected' });
    };
  }

  private handleMessage(data: ArrayBuffer): void {
    if (data.byteLength < HEADER_SIZE) return;
    const msg = MessageCodec.decode(data);

    switch (msg.type) {
      case MessageType.ConnectAck: {
        this.playerId = msg.payload.getUint32(msg.payloadOffset, true);
        this.playerNetId = msg.payload.getUint32(msg.payloadOffset + 4, true);
        this.connected = true;
        this.eventQueue.push({ type: 'connected', data: { playerId: this.playerId, netId: this.playerNetId } });
        break;
      }

      case MessageType.EntitySpawn: {
        const spawn = MessageCodec.decodeEntitySpawn(msg.payload, msg.payloadOffset);
        this.eventQueue.push({ type: 'spawn', data: spawn });
        break;
      }

      case MessageType.EntityDestroy: {
        const netId = msg.payload.getUint32(msg.payloadOffset, true);
        this.eventQueue.push({ type: 'destroy', data: { netId } });
        break;
      }

      case MessageType.DeltaUpdate: {
        const entries = MessageCodec.decodeDeltaUpdate(msg.payload, msg.payloadOffset);
        this.eventQueue.push({ type: 'delta', data: { entries, serverTimestamp: msg.timestamp } });
        break;
      }

      case MessageType.ChatReceive: {
        const chat = TradeCodec.decodeChatReceive(msg.payload, msg.payloadOffset);
        this.eventQueue.push({ type: 'chat', data: chat });
        break;
      }

      case MessageType.TradeOffer: {
        const trade = TradeCodec.decodeTradeOffer(msg.payload, msg.payloadOffset);
        this.eventQueue.push({ type: 'trade_offer', data: trade });
        break;
      }

      case MessageType.TradeAccept: {
        const tradeId = msg.payload.getUint32(msg.payloadOffset, true);
        this.eventQueue.push({ type: 'trade_accept', data: { tradeId } });
        break;
      }

      case MessageType.TradeDecline: {
        const tradeId = msg.payload.getUint32(msg.payloadOffset, true);
        this.eventQueue.push({ type: 'trade_decline', data: { tradeId } });
        break;
      }

      case MessageType.FullSnapshot: {
        // Player list
        const players = TradeCodec.decodePlayerList(msg.payload, msg.payloadOffset);
        this.eventQueue.push({ type: 'player_list', data: players });
        break;
      }
    }
  }

  /** Drain event queue */
  pollEvents(): NetworkEvent[] {
    const events = this.eventQueue;
    this.eventQueue = [];
    return events;
  }

  disconnect(): void {
    if (this.sendInterval) clearInterval(this.sendInterval);
    this.ws?.close();
    this.ws = null;
    this.connected = false;
  }
}
