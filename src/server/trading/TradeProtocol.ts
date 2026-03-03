/**
 * TradeProtocol - Binary trade message encode/decode
 *
 * TradeOffer: [header(7) + tradeId(u32) + fromId(u32) + toId(u32) + offerCount(u8) + requestCount(u8) + items...]
 * Each item: [type(u8) + id(u16) + qty(u16)] = 5 bytes
 * type: 0 = resource, 1 = product, 2 = money (id=0, qty=amount)
 *
 * TradeAccept/Decline: [header(7) + tradeId(u32)] = 11 bytes
 *
 * PlayerList: [header(7) + count(u8) + entries...] per entry: [clientId(u32) + nameLen(u8) + name]
 * ChatReceive: [header(7) + senderLen(u8) + sender + msgLen(u8) + message]
 */

import { MessageType, HEADER_SIZE, writeHeader } from '../../shared/protocol';

const BUFFER_SIZE = 4096;

export interface TradeItem {
  type: number; // 0=resource, 1=product, 2=money
  id: number;
  qty: number;
}

export interface TradeOfferData {
  tradeId: number;
  fromId: number;
  toId: number;
  offer: TradeItem[];
  request: TradeItem[];
}

export class TradeCodec {
  private buffer = new ArrayBuffer(BUFFER_SIZE);
  private view = new DataView(this.buffer);
  private u8 = new Uint8Array(this.buffer);
  private seq = 0;

  encodeTradeOffer(data: TradeOfferData): ArrayBuffer {
    let off = 0;
    writeHeader(this.view, off, MessageType.TradeOffer, this.seq++, Date.now() & 0xFFFFFFFF);
    off = HEADER_SIZE;
    this.view.setUint32(off, data.tradeId, true); off += 4;
    this.view.setUint32(off, data.fromId, true); off += 4;
    this.view.setUint32(off, data.toId, true); off += 4;
    this.view.setUint8(off, data.offer.length); off += 1;
    this.view.setUint8(off, data.request.length); off += 1;

    for (const item of data.offer) {
      this.view.setUint8(off, item.type); off += 1;
      this.view.setUint16(off, item.id, true); off += 2;
      this.view.setUint16(off, item.qty, true); off += 2;
    }
    for (const item of data.request) {
      this.view.setUint8(off, item.type); off += 1;
      this.view.setUint16(off, item.id, true); off += 2;
      this.view.setUint16(off, item.qty, true); off += 2;
    }
    return this.buffer.slice(0, off);
  }

  encodeTradeResponse(type: MessageType.TradeAccept | MessageType.TradeDecline, tradeId: number): ArrayBuffer {
    writeHeader(this.view, 0, type, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint32(HEADER_SIZE, tradeId, true);
    return this.buffer.slice(0, HEADER_SIZE + 4);
  }

  encodeChatReceive(sender: string, message: string): ArrayBuffer {
    const senderBytes = new TextEncoder().encode(sender);
    const msgBytes = new TextEncoder().encode(message);
    const size = HEADER_SIZE + 1 + senderBytes.length + 1 + msgBytes.length;
    writeHeader(this.view, 0, MessageType.ChatReceive, this.seq++, Date.now() & 0xFFFFFFFF);
    let off = HEADER_SIZE;
    this.view.setUint8(off, senderBytes.length); off += 1;
    this.u8.set(senderBytes, off); off += senderBytes.length;
    this.view.setUint8(off, msgBytes.length); off += 1;
    this.u8.set(msgBytes, off); off += msgBytes.length;
    return this.buffer.slice(0, size);
  }

  encodePlayerList(players: { clientId: number; name: string }[]): ArrayBuffer {
    let off = HEADER_SIZE;
    // Use FullSnapshot type for player list (repurpose)
    writeHeader(this.view, 0, MessageType.FullSnapshot, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint8(off, players.length); off += 1;
    for (const p of players) {
      this.view.setUint32(off, p.clientId, true); off += 4;
      const nameBytes = new TextEncoder().encode(p.name);
      this.view.setUint8(off, nameBytes.length); off += 1;
      this.u8.set(nameBytes, off); off += nameBytes.length;
    }
    return this.buffer.slice(0, off);
  }

  static decodeTradeOffer(view: DataView, offset: number): TradeOfferData {
    const tradeId = view.getUint32(offset, true); offset += 4;
    const fromId = view.getUint32(offset, true); offset += 4;
    const toId = view.getUint32(offset, true); offset += 4;
    const offerCount = view.getUint8(offset); offset += 1;
    const requestCount = view.getUint8(offset); offset += 1;

    const offer: TradeItem[] = [];
    for (let i = 0; i < offerCount; i++) {
      const type = view.getUint8(offset); offset += 1;
      const id = view.getUint16(offset, true); offset += 2;
      const qty = view.getUint16(offset, true); offset += 2;
      offer.push({ type, id, qty });
    }

    const request: TradeItem[] = [];
    for (let i = 0; i < requestCount; i++) {
      const type = view.getUint8(offset); offset += 1;
      const id = view.getUint16(offset, true); offset += 2;
      const qty = view.getUint16(offset, true); offset += 2;
      request.push({ type, id, qty });
    }

    return { tradeId, fromId, toId, offer, request };
  }

  static decodeChatReceive(view: DataView, offset: number): { sender: string; message: string } {
    const senderLen = view.getUint8(offset); offset += 1;
    const senderBytes = new Uint8Array(view.buffer, view.byteOffset + offset, senderLen);
    const sender = new TextDecoder().decode(senderBytes); offset += senderLen;
    const msgLen = view.getUint8(offset); offset += 1;
    const msgBytes = new Uint8Array(view.buffer, view.byteOffset + offset, msgLen);
    const message = new TextDecoder().decode(msgBytes);
    return { sender, message };
  }

  static decodePlayerList(view: DataView, offset: number): { clientId: number; name: string }[] {
    const count = view.getUint8(offset); offset += 1;
    const players: { clientId: number; name: string }[] = [];
    for (let i = 0; i < count; i++) {
      const clientId = view.getUint32(offset, true); offset += 4;
      const nameLen = view.getUint8(offset); offset += 1;
      const nameBytes = new Uint8Array(view.buffer, view.byteOffset + offset, nameLen);
      players.push({ clientId, name: new TextDecoder().decode(nameBytes) });
      offset += nameLen;
    }
    return players;
  }
}
