/**
 * ChatSystem - Chat send/receive over binary protocol
 */

import { MessageType, HEADER_SIZE, writeHeader } from '../../shared/protocol';
import type { NetworkClient } from './NetworkClient';

export class ChatSystem {
  private codec = new ChatCodec();

  /** Send chat message to server */
  send(netClient: NetworkClient, message: string): void {
    if (!netClient.connected) return;
    const buf = this.codec.encodeChatSend(message);
    (netClient as any).ws?.send(buf);
  }
}

class ChatCodec {
  private buffer = new ArrayBuffer(1024);
  private view = new DataView(this.buffer);
  private u8 = new Uint8Array(this.buffer);
  private seq = 0;

  /** Encode ChatSend: [header(7) + msgLen(u8) + message] */
  encodeChatSend(message: string): ArrayBuffer {
    const msgBytes = new TextEncoder().encode(message.substring(0, 200));
    const size = HEADER_SIZE + 1 + msgBytes.length;
    writeHeader(this.view, 0, MessageType.ChatSend, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint8(HEADER_SIZE, msgBytes.length);
    this.u8.set(msgBytes, HEADER_SIZE + 1);
    return this.buffer.slice(0, size);
  }
}
