/**
 * GameServer - Server tick loop, Bun WebSocket on /ws/game
 */

import { ServerWorld } from './ServerWorld';
import { ClientSession } from './ClientSession';
import { AOIManager } from './AOIManager';
import { MessageCodec } from '../shared/MessageCodec';
import { MessageType, HEADER_SIZE } from '../shared/protocol';
import { SIM_TICK_MS, NET_SEND_MS, PLAYER_SPEED, WS_GAME_PATH, STORE_WIDTH, STORE_DEPTH } from '../shared/constants';
import { ComponentType, AgentRole, MeshTypeId, AgentBehaviorState } from '../engine/ecs/Components';
import { AGENT_PROFILES } from './ai/AgentProfiles';
import { type BTNode } from './ai/BehaviorTree';
import { createShopperBT } from './ai/ShopperBehavior';
import { createWorkerBT } from './ai/WorkerBehavior';
import { createDriverBT } from './ai/DriverBehavior';
import { createStockerBT } from './ai/StockerBehavior';
import { createCashierBT } from './ai/CashierBehavior';
import { createManagerBT } from './ai/ManagerBehavior';
import { EconomyEngine } from './simulation/EconomyEngine';
import { ECONOMY_TICK_RATE } from '../shared/constants';
import { TokenAuth } from './auth/TokenAuth';
import { PlayerProfileStore } from './auth/PlayerProfile';
import { TradeSystem } from './trading/TradeSystem';
import { TradeCodec } from './trading/TradeProtocol';

interface NPCAgent {
  entity: number;
  netId: number;
  role: AgentRole;
  bt: BTNode;
  data: Record<string, any>;
}

export class GameServer {
  readonly serverWorld = new ServerWorld();
  readonly aoi = new AOIManager();
  private clients = new Map<any, ClientSession>();
  private nextClientId = 1;
  private codec = new MessageCodec();
  private tradeCodec = new TradeCodec();
  private simInterval: ReturnType<typeof setInterval> | null = null;
  private netInterval: ReturnType<typeof setInterval> | null = null;
  private npcs: NPCAgent[] = [];
  readonly economy = new EconomyEngine();
  private economyAccum = 0;
  readonly auth = new TokenAuth();
  readonly profiles = new PlayerProfileStore();
  readonly tradeSystem = new TradeSystem();

  start(): void {
    this.spawnNPCs();
    // 60Hz simulation tick
    this.simInterval = setInterval(() => this.simTick(), SIM_TICK_MS);
    // 20Hz network broadcast
    this.netInterval = setInterval(() => this.netTick(), NET_SEND_MS);
    console.log(`[GameServer] Started - 60Hz sim, 20Hz net, ${this.npcs.length} NPCs`);
  }

  private spawnNPCs(): void {
    // Shoppers (50)
    for (let i = 0; i < 50; i++) {
      this.spawnNPC(AgentRole.Shopper,
        (Math.random() - 0.5) * STORE_WIDTH * 0.8,
        STORE_DEPTH / 2 + 2,
        () => createShopperBT());
    }
    // Shelf Stockers (8)
    for (let i = 0; i < 8; i++) {
      this.spawnNPC(AgentRole.ShelfStocker,
        STORE_WIDTH / 2 - 2,
        -STORE_DEPTH / 2 + 2,
        () => createStockerBT());
    }
    // Cashiers (2)
    for (let i = 0; i < 2; i++) {
      this.spawnNPC(AgentRole.Cashier,
        -3 + i * 6,
        STORE_DEPTH / 2 - 3,
        () => createCashierBT(i));
    }
    // Workers (10)
    for (let i = 0; i < 10; i++) {
      const sx = -STORE_WIDTH / 2 - 10 + (i % 5) * 4;
      const sz = -STORE_DEPTH / 2 - 5 + Math.floor(i / 5) * 4;
      this.spawnNPC(AgentRole.FactoryWorker, sx, sz, () => createWorkerBT(sx, sz));
    }
    // Drivers (4)
    for (let i = 0; i < 4; i++) {
      this.spawnNPC(AgentRole.TruckDriver, 15 + i * 3, -STORE_DEPTH / 2 - 5, () => createDriverBT());
    }
    // Manager (1)
    this.spawnNPC(AgentRole.Manager, 0, 0, () => createManagerBT());
  }

  private spawnNPC(role: AgentRole, x: number, z: number, btFactory: () => BTNode): void {
    const profile = AGENT_PROFILES[role];
    const { entity, netId } = this.serverWorld.createNetworkedEntity();
    const idx = this.serverWorld.world.getIndex(entity);
    const w = this.serverWorld.world;

    w.addComponent(entity, ComponentType.Position3D);
    w.position.set(idx, x, profile.scaleY / 2, z);

    w.addComponent(entity, ComponentType.Scale);
    w.scale.set(idx, 0.5, profile.scaleY, 0.5);

    w.addComponent(entity, ComponentType.Color);
    w.color.set(idx, profile.color[0], profile.color[1], profile.color[2], 1);

    w.addComponent(entity, ComponentType.MeshType);
    w.meshType.set(idx, MeshTypeId.NPC);

    w.addComponent(entity, ComponentType.AgentState);
    w.agentState.set(idx, role, AgentBehaviorState.Idle);

    this.aoi.update(netId, x, z);

    this.npcs.push({ entity, netId, role, bt: btFactory(), data: {} });
  }

  stop(): void {
    if (this.simInterval) clearInterval(this.simInterval);
    if (this.netInterval) clearInterval(this.netInterval);
  }

  handleOpen(ws: any): void {
    // Client connected but not yet "joined" until Connect message
  }

  handleMessage(ws: any, data: ArrayBuffer): void {
    if (data.byteLength < HEADER_SIZE) return;
    const msg = MessageCodec.decode(data);

    switch (msg.type) {
      case MessageType.Connect: {
        const nameLen = msg.payload.getUint8(msg.payloadOffset);
        const nameBytes = new Uint8Array(data, msg.payloadOffset + 1, nameLen);
        const name = new TextDecoder().decode(nameBytes);

        const id = this.nextClientId++;
        const session = new ClientSession(id, name, ws);

        // Auth and profile
        const token = this.auth.authenticate(name);
        const profile = this.profiles.getOrCreate(name);
        this.profiles.setOnline(name, id);

        // Create server-side player entity
        const { entity, netId } = this.serverWorld.createPlayerEntity(name);
        session.playerEntity = entity;
        session.playerNetId = netId;

        this.clients.set(ws, session);

        // Create player economy
        this.economy.createPlayerEconomy(id);

        // Send ack
        session.send(this.codec.encodeConnectAck(id, netId));

        // Send existing entities to new client
        this.sendFullState(session);

        // Send player list to new client
        this.sendPlayerList(session);

        // Notify all other clients about new player
        this.broadcastSpawn(session, entity, netId);

        // Send updated player list to all clients
        this.broadcastPlayerList();

        console.log(`[GameServer] ${name} connected (id=${id}, netId=${netId})`);
        break;
      }

      case MessageType.PlayerInput: {
        const session = this.clients.get(ws);
        if (!session) return;
        session.moveX = msg.payload.getFloat32(msg.payloadOffset, true);
        session.moveZ = msg.payload.getFloat32(msg.payloadOffset + 4, true);
        session.interact = msg.payload.getUint8(msg.payloadOffset + 8) !== 0;
        break;
      }

      case MessageType.ChatSend: {
        const session = this.clients.get(ws);
        if (!session) return;
        const msgLen = msg.payload.getUint8(msg.payloadOffset);
        const msgBytes = new Uint8Array(data, msg.payloadOffset + 1, msgLen);
        const chatText = new TextDecoder().decode(msgBytes);

        // Broadcast to all clients
        const chatMsg = this.tradeCodec.encodeChatReceive(session.name, chatText);
        for (const [, other] of this.clients) {
          other.send(chatMsg);
        }
        break;
      }

      case MessageType.TradeOffer: {
        const session = this.clients.get(ws);
        if (!session) return;
        const tradeData = TradeCodec.decodeTradeOffer(msg.payload, msg.payloadOffset);

        const trade = this.tradeSystem.createOffer(
          session.id, tradeData.toId, tradeData.offer, tradeData.request
        );

        // Send trade offer to target client
        const targetSession = this.getSessionByClientId(tradeData.toId);
        if (targetSession) {
          const offerMsg = this.tradeCodec.encodeTradeOffer({
            tradeId: trade.tradeId,
            fromId: session.id,
            toId: tradeData.toId,
            offer: tradeData.offer,
            request: tradeData.request,
          });
          targetSession.send(offerMsg);
        }
        break;
      }

      case MessageType.TradeAccept: {
        const session = this.clients.get(ws);
        if (!session) return;
        const tradeId = msg.payload.getUint32(msg.payloadOffset, true);

        const success = this.tradeSystem.accept(tradeId, this.economy);
        if (success) {
          // Notify both parties
          const acceptMsg = this.tradeCodec.encodeTradeResponse(MessageType.TradeAccept, tradeId);
          const trade = this.tradeSystem.getOffer(tradeId);
          // Trade was deleted on accept, notify all involved
          for (const [, s] of this.clients) {
            s.send(acceptMsg);
          }
        }
        break;
      }

      case MessageType.TradeDecline: {
        const session = this.clients.get(ws);
        if (!session) return;
        const declineTradeId = msg.payload.getUint32(msg.payloadOffset, true);
        this.tradeSystem.decline(declineTradeId);

        const declineMsg = this.tradeCodec.encodeTradeResponse(MessageType.TradeDecline, declineTradeId);
        for (const [, s] of this.clients) {
          s.send(declineMsg);
        }
        break;
      }

      case MessageType.Disconnect: {
        this.handleClose(ws);
        break;
      }
    }
  }

  handleClose(ws: any): void {
    const session = this.clients.get(ws);
    if (!session) return;

    // Notify others
    const destroyMsg = this.codec.encodeEntityDestroy(session.playerNetId);
    for (const [, other] of this.clients) {
      if (other !== session) other.send(destroyMsg);
    }

    this.profiles.setOffline(session.name);
    this.aoi.remove(session.playerNetId);
    this.serverWorld.destroyNetworkedEntity(session.playerEntity);
    this.clients.delete(ws);

    // Broadcast updated player list
    this.broadcastPlayerList();

    console.log(`[GameServer] ${session.name} disconnected`);
  }

  private simTick(): void {
    const dt = SIM_TICK_MS / 1000;
    const w = this.serverWorld.world;

    // Apply player inputs
    for (const [, session] of this.clients) {
      if (session.playerEntity < 0) continue;
      const idx = w.getIndex(session.playerEntity);
      w.position.x[idx] += session.moveX * PLAYER_SPEED * dt;
      w.position.z[idx] += session.moveZ * PLAYER_SPEED * dt;
    }

    // Tick NPC behavior trees
    for (const npc of this.npcs) {
      const idx = w.getIndex(npc.entity);
      const profile = AGENT_PROFILES[npc.role];
      const ctx = {
        dt,
        x: w.position.x[idx],
        z: w.position.z[idx],
        speed: profile.speed,
        agentData: npc.data,
      };

      npc.bt.tick(npc.entity, ctx);

      // Write back position
      w.position.x[idx] = ctx.x;
      w.position.z[idx] = ctx.z;

      // Update AOI
      this.aoi.update(npc.netId, ctx.x, ctx.z);
    }

    // Update AOI positions
    for (const [, session] of this.clients) {
      if (session.playerEntity < 0) continue;
      const idx = w.getIndex(session.playerEntity);
      session.aoiCenterX = w.position.x[idx];
      session.aoiCenterZ = w.position.z[idx];
      this.aoi.update(session.playerNetId, w.position.x[idx], w.position.z[idx]);
    }

    // Economy tick at 1Hz
    this.economyAccum += dt;
    if (this.economyAccum >= 1.0 / ECONOMY_TICK_RATE) {
      this.economy.tick(this.economyAccum);
      this.economyAccum = 0;
    }
  }

  private netTick(): void {
    const positions = this.serverWorld.getNetworkedPositions();
    if (positions.length === 0) return;

    // For now, send all positions to all clients (AOI filtering comes with scale)
    const deltaMsg = this.codec.encodeDeltaUpdate(positions);

    for (const [, session] of this.clients) {
      session.send(deltaMsg);
    }
  }

  private sendFullState(newSession: ClientSession): void {
    const w = this.serverWorld.world;
    const mask = ComponentType.Position3D | ComponentType.NetworkId | ComponentType.Scale | ComponentType.Color;

    w.forEach(mask, (entity, index) => {
      const netId = w.networkId.netId[index];
      if (netId === newSession.playerNetId) return; // Skip self

      const spawn = this.codec.encodeEntitySpawn(
        netId,
        w.position.x[index], w.position.y[index], w.position.z[index],
        w.scale.x[index], w.scale.y[index], w.scale.z[index],
        w.color.r[index], w.color.g[index], w.color.b[index], w.color.a[index],
        0 // role
      );
      newSession.send(spawn);
    });
  }

  private broadcastSpawn(sourceSession: ClientSession, entity: number, netId: number): void {
    const w = this.serverWorld.world;
    const idx = w.getIndex(entity);

    const spawn = this.codec.encodeEntitySpawn(
      netId,
      w.position.x[idx], w.position.y[idx], w.position.z[idx],
      w.scale.x[idx], w.scale.y[idx], w.scale.z[idx],
      w.color.r[idx], w.color.g[idx], w.color.b[idx], w.color.a[idx],
      0
    );

    for (const [, session] of this.clients) {
      if (session !== sourceSession) session.send(spawn);
    }
  }

  private getSessionByClientId(clientId: number): ClientSession | undefined {
    for (const [, session] of this.clients) {
      if (session.id === clientId) return session;
    }
    return undefined;
  }

  private sendPlayerList(session: ClientSession): void {
    const players: { clientId: number; name: string }[] = [];
    for (const [, s] of this.clients) {
      if (s !== session) {
        players.push({ clientId: s.id, name: s.name });
      }
    }
    session.send(this.tradeCodec.encodePlayerList(players));
  }

  private broadcastPlayerList(): void {
    for (const [, session] of this.clients) {
      this.sendPlayerList(session);
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }
}
