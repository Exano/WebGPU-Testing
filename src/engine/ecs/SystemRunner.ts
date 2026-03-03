/**
 * SystemRunner - Fixed 60Hz timestep with accumulator pattern
 */

import { SIM_TICK_MS } from '../../shared/constants';

export interface System {
  update(dt: number, world: any): void;
}

export class SystemRunner {
  private systems: System[] = [];
  private accumulator = 0;
  private fixedDt: number;
  tickCount = 0;

  constructor(fixedHz: number = 60) {
    this.fixedDt = 1 / fixedHz;
  }

  add(system: System): void {
    this.systems.push(system);
  }

  /** Call each frame with variable frame dt (seconds) */
  update(frameDt: number, world: any): void {
    // Clamp max frame time to prevent spiral of death
    this.accumulator += Math.min(frameDt, 0.1);

    while (this.accumulator >= this.fixedDt) {
      for (const sys of this.systems) {
        sys.update(this.fixedDt, world);
      }
      this.accumulator -= this.fixedDt;
      this.tickCount++;
    }
  }

  /** Get interpolation alpha for rendering between ticks */
  getAlpha(): number {
    return this.accumulator / this.fixedDt;
  }
}
