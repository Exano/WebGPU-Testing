/**
 * MessageCodec - Zero-alloc binary encode/decode over reusable ArrayBuffer
 */

import { MessageType, HEADER_SIZE, writeHeader, readHeader } from './protocol';

const BUFFER_SIZE = 65536;

export class MessageCodec {
  private buffer = new ArrayBuffer(BUFFER_SIZE);
  private view = new DataView(this.buffer);
  private u8 = new Uint8Array(this.buffer);
  private seq = 0;

  /** Encode PlayerInput: [header(7) + moveX(f32) + moveZ(f32) + flags(u8)] = 16 bytes */
  encodePlayerInput(moveX: number, moveZ: number, interact: boolean): ArrayBuffer {
    const size = HEADER_SIZE + 9;
    writeHeader(this.view, 0, MessageType.PlayerInput, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setFloat32(HEADER_SIZE, moveX, true);
    this.view.setFloat32(HEADER_SIZE + 4, moveZ, true);
    this.view.setUint8(HEADER_SIZE + 8, interact ? 1 : 0);
    return this.buffer.slice(0, size);
  }

  /** Encode Connect: [header(7) + nameLength(u8) + name(utf8)] */
  encodeConnect(name: string): ArrayBuffer {
    const nameBytes = new TextEncoder().encode(name);
    const size = HEADER_SIZE + 1 + nameBytes.length;
    writeHeader(this.view, 0, MessageType.Connect, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint8(HEADER_SIZE, nameBytes.length);
    this.u8.set(nameBytes, HEADER_SIZE + 1);
    return this.buffer.slice(0, size);
  }

  /** Encode EntitySpawn: [header(7) + netId(u32) + x(f32) + y(f32) + z(f32) + sx(f32) + sy(f32) + sz(f32) + r(f32) + g(f32) + b(f32) + a(f32) + role(u8)] = 52 bytes */
  encodeEntitySpawn(netId: number, x: number, y: number, z: number,
                    sx: number, sy: number, sz: number,
                    r: number, g: number, b: number, a: number, role: number): ArrayBuffer {
    const size = HEADER_SIZE + 45;
    writeHeader(this.view, 0, MessageType.EntitySpawn, this.seq++, Date.now() & 0xFFFFFFFF);
    let off = HEADER_SIZE;
    this.view.setUint32(off, netId, true); off += 4;
    this.view.setFloat32(off, x, true); off += 4;
    this.view.setFloat32(off, y, true); off += 4;
    this.view.setFloat32(off, z, true); off += 4;
    this.view.setFloat32(off, sx, true); off += 4;
    this.view.setFloat32(off, sy, true); off += 4;
    this.view.setFloat32(off, sz, true); off += 4;
    this.view.setFloat32(off, r, true); off += 4;
    this.view.setFloat32(off, g, true); off += 4;
    this.view.setFloat32(off, b, true); off += 4;
    this.view.setFloat32(off, a, true); off += 4;
    this.view.setUint8(off, role);
    return this.buffer.slice(0, size);
  }

  /** Encode DeltaUpdate: [header(7) + count(u16) + entries...] per entry: [netId(u32) + x(f32) + y(f32) + z(f32)] = 16 bytes */
  encodeDeltaUpdate(entries: { netId: number; x: number; y: number; z: number }[]): ArrayBuffer {
    const size = HEADER_SIZE + 2 + entries.length * 16;
    writeHeader(this.view, 0, MessageType.DeltaUpdate, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint16(HEADER_SIZE, entries.length, true);
    let off = HEADER_SIZE + 2;
    for (const e of entries) {
      this.view.setUint32(off, e.netId, true); off += 4;
      this.view.setFloat32(off, e.x, true); off += 4;
      this.view.setFloat32(off, e.y, true); off += 4;
      this.view.setFloat32(off, e.z, true); off += 4;
    }
    return this.buffer.slice(0, size);
  }

  /** Encode EntityDestroy: [header(7) + netId(u32)] = 11 bytes */
  encodeEntityDestroy(netId: number): ArrayBuffer {
    const size = HEADER_SIZE + 4;
    writeHeader(this.view, 0, MessageType.EntityDestroy, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint32(HEADER_SIZE, netId, true);
    return this.buffer.slice(0, size);
  }

  /** Encode ConnectAck: [header(7) + playerId(u32) + playerNetId(u32)] = 15 bytes */
  encodeConnectAck(playerId: number, playerNetId: number): ArrayBuffer {
    const size = HEADER_SIZE + 8;
    writeHeader(this.view, 0, MessageType.ConnectAck, this.seq++, Date.now() & 0xFFFFFFFF);
    this.view.setUint32(HEADER_SIZE, playerId, true);
    this.view.setUint32(HEADER_SIZE + 4, playerNetId, true);
    return this.buffer.slice(0, size);
  }

  /** Decode any message - returns header + typed payload */
  static decode(data: ArrayBuffer): { type: MessageType; seq: number; timestamp: number; payload: DataView; payloadOffset: number } {
    const view = new DataView(data);
    const header = readHeader(view, 0);
    return { ...header, payload: view, payloadOffset: HEADER_SIZE };
  }

  /** Decode DeltaUpdate payload */
  static decodeDeltaUpdate(view: DataView, offset: number): { netId: number; x: number; y: number; z: number }[] {
    const count = view.getUint16(offset, true);
    offset += 2;
    const entries: { netId: number; x: number; y: number; z: number }[] = [];
    for (let i = 0; i < count; i++) {
      entries.push({
        netId: view.getUint32(offset, true),
        x: view.getFloat32(offset + 4, true),
        y: view.getFloat32(offset + 8, true),
        z: view.getFloat32(offset + 12, true),
      });
      offset += 16;
    }
    return entries;
  }

  /** Decode EntitySpawn payload */
  static decodeEntitySpawn(view: DataView, offset: number) {
    return {
      netId: view.getUint32(offset, true),
      x: view.getFloat32(offset + 4, true),
      y: view.getFloat32(offset + 8, true),
      z: view.getFloat32(offset + 12, true),
      sx: view.getFloat32(offset + 16, true),
      sy: view.getFloat32(offset + 20, true),
      sz: view.getFloat32(offset + 24, true),
      r: view.getFloat32(offset + 28, true),
      g: view.getFloat32(offset + 32, true),
      b: view.getFloat32(offset + 36, true),
      a: view.getFloat32(offset + 40, true),
      role: view.getUint8(offset + 44),
    };
  }
}
