/**
 * Interpolation - Snapshot buffer with server-time interpolation
 *
 * Based on Valve Source Engine / Glenn Fiedler / Gabriel Gambetta approaches:
 * - Client renders remote entities "in the past" using server timestamps
 * - Clock offset synchronization between client and server
 * - Proper lerp factor from server timestamps (not arrival times)
 * - Limited linear extrapolation as fallback
 */

import { NET_SEND_RATE } from '../../shared/constants';

interface Snapshot {
  serverTime: number; // Server timestamp (ms) from packet header
  arrivalTime: number; // Local performance.now() when received (for offset calc)
  x: number;
  y: number;
  z: number;
}

// Interpolation delay: 2x server send interval + jitter margin
// At 20Hz send rate: 2 * 50ms + 16ms = 116ms
const INTERP_RATIO = 2;
const JITTER_MARGIN_MS = 16;
const INTERP_DELAY_MS = INTERP_RATIO * (1000 / NET_SEND_RATE) + JITTER_MARGIN_MS;

// Max extrapolation before freezing (ms)
const MAX_EXTRAPOLATION_MS = 200;

// Max snapshots to keep per entity
const MAX_BUFFER_SIZE = 30;

// Clock offset smoothing factor (lower = smoother, slower to adapt)
const CLOCK_SMOOTH_FACTOR = 0.1;

export class InterpolationBuffer {
  private buffers = new Map<number, Snapshot[]>();
  private clockOffset = 0; // serverTime - localTime
  private clockInitialized = false;

  /**
   * Push a new snapshot with the server's timestamp from the packet header
   */
  push(netId: number, x: number, y: number, z: number, serverTimestamp: number): void {
    const localNow = performance.now();

    // Update clock offset estimate
    // offset = serverTime - localTime
    const measuredOffset = serverTimestamp - localNow;
    if (!this.clockInitialized) {
      this.clockOffset = measuredOffset;
      this.clockInitialized = true;
    } else {
      // Exponential moving average for smooth clock sync
      this.clockOffset += (measuredOffset - this.clockOffset) * CLOCK_SMOOTH_FACTOR;
    }

    if (!this.buffers.has(netId)) {
      this.buffers.set(netId, []);
    }
    const buf = this.buffers.get(netId)!;

    // Only add if newer than last snapshot (handles out-of-order packets)
    if (buf.length > 0 && serverTimestamp <= buf[buf.length - 1].serverTime) {
      return;
    }

    buf.push({ serverTime: serverTimestamp, arrivalTime: localNow, x, y, z });

    // Prune: keep buffer bounded but don't prune what we still need
    while (buf.length > MAX_BUFFER_SIZE) {
      buf.shift();
    }
  }

  /**
   * Get interpolated position for an entity.
   * Uses server timestamps for lerp factor calculation.
   */
  get(netId: number): { x: number; y: number; z: number } | null {
    const buf = this.buffers.get(netId);
    if (!buf || buf.length === 0) return null;

    // Compute render time in SERVER time coordinates
    // We render in the past: serverTimeNow - interpolationDelay
    const localNow = performance.now();
    const serverTimeNow = localNow + this.clockOffset;
    const renderTime = serverTimeNow - INTERP_DELAY_MS;

    // Find bracketing snapshots: A.serverTime <= renderTime <= B.serverTime
    let a: Snapshot | null = null;
    let b: Snapshot | null = null;

    for (let i = 0; i < buf.length - 1; i++) {
      if (buf[i].serverTime <= renderTime && buf[i + 1].serverTime >= renderTime) {
        a = buf[i];
        b = buf[i + 1];
        break;
      }
    }

    if (a && b) {
      // Standard interpolation between two known states
      const totalInterval = b.serverTime - a.serverTime;
      if (totalInterval <= 0) return { x: b.x, y: b.y, z: b.z };

      const alpha = Math.max(0, Math.min(1, (renderTime - a.serverTime) / totalInterval));
      return {
        x: a.x + (b.x - a.x) * alpha,
        y: a.y + (b.y - a.y) * alpha,
        z: a.z + (b.z - a.z) * alpha,
      };
    }

    // renderTime is beyond our newest snapshot — try limited extrapolation
    const newest = buf[buf.length - 1];
    if (renderTime > newest.serverTime) {
      // Need at least 2 snapshots for velocity estimation
      if (buf.length >= 2) {
        const prev = buf[buf.length - 2];
        const dt = newest.serverTime - prev.serverTime;
        if (dt > 0) {
          const overrun = renderTime - newest.serverTime;
          if (overrun < MAX_EXTRAPOLATION_MS) {
            // Linear extrapolation using last known velocity
            const vx = (newest.x - prev.x) / dt;
            const vy = (newest.y - prev.y) / dt;
            const vz = (newest.z - prev.z) / dt;
            return {
              x: newest.x + vx * overrun,
              y: newest.y + vy * overrun,
              z: newest.z + vz * overrun,
            };
          }
        }
      }
      // Freeze at last known position
      return { x: newest.x, y: newest.y, z: newest.z };
    }

    // renderTime is before our oldest snapshot (shouldn't normally happen)
    const oldest = buf[0];
    return { x: oldest.x, y: oldest.y, z: oldest.z };
  }

  /**
   * Prune snapshots older than what we need for interpolation
   */
  pruneOld(): void {
    const localNow = performance.now();
    const serverTimeNow = localNow + this.clockOffset;
    const renderTime = serverTimeNow - INTERP_DELAY_MS;
    // Keep a safety margin of 500ms of history
    const cutoff = renderTime - 500;

    for (const [netId, buf] of this.buffers) {
      // Keep at least 2 snapshots
      while (buf.length > 2 && buf[0].serverTime < cutoff) {
        buf.shift();
      }
    }
  }

  remove(netId: number): void {
    this.buffers.delete(netId);
  }

  clear(): void {
    this.buffers.clear();
    this.clockInitialized = false;
  }
}
