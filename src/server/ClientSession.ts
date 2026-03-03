/**
 * ClientSession - Per-client state: player entity, name, send queue
 */

import type { Entity } from '../engine/ecs/EntityPool';

export class ClientSession {
  readonly id: number;
  readonly name: string;
  readonly ws: any; // Bun WebSocket
  playerEntity: Entity = -1;
  playerNetId: number = 0;
  lastAckSeq = 0;
  aoiCenterX = 0;
  aoiCenterZ = 0;

  // Pending input
  moveX = 0;
  moveZ = 0;
  interact = false;

  constructor(id: number, name: string, ws: any) {
    this.id = id;
    this.name = name;
    this.ws = ws;
  }

  send(data: ArrayBuffer): void {
    try {
      this.ws.send(data);
    } catch {}
  }
}
