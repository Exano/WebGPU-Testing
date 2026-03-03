/**
 * Binary protocol message types and header format
 * Header: [type:u8, seq:u16, timestamp:u32] = 7 bytes
 */

export enum MessageType {
  // Client -> Server
  Connect       = 1,
  PlayerInput   = 2,
  Disconnect    = 3,
  ChatSend      = 4,

  // Server -> Client
  ConnectAck    = 10,
  DeltaUpdate   = 11,
  EntitySpawn   = 12,
  EntityDestroy = 13,
  FullSnapshot  = 14,
  ChatReceive   = 15,

  // Trading
  TradeOffer    = 20,
  TradeAccept   = 21,
  TradeDecline  = 22,
}

export const HEADER_SIZE = 7;

export function writeHeader(buf: DataView, offset: number, type: MessageType, seq: number, timestamp: number): void {
  buf.setUint8(offset, type);
  buf.setUint16(offset + 1, seq, true);
  buf.setUint32(offset + 3, timestamp, true);
}

export function readHeader(buf: DataView, offset: number): { type: MessageType; seq: number; timestamp: number } {
  return {
    type: buf.getUint8(offset) as MessageType,
    seq: buf.getUint16(offset + 1, true),
    timestamp: buf.getUint32(offset + 3, true),
  };
}
