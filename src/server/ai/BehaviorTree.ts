/**
 * BehaviorTree - Sequence, Selector, Condition, Action, Repeater nodes
 */

export enum BTStatus {
  Success = 0,
  Failure = 1,
  Running = 2,
}

export interface BTNode {
  tick(entity: number, ctx: any): BTStatus;
  reset?(): void;
}

/** Runs children in order; fails on first failure */
export class Sequence implements BTNode {
  private current = 0;
  constructor(private children: BTNode[]) {}

  tick(entity: number, ctx: any): BTStatus {
    while (this.current < this.children.length) {
      const status = this.children[this.current].tick(entity, ctx);
      if (status === BTStatus.Running) return BTStatus.Running;
      if (status === BTStatus.Failure) {
        this.current = 0;
        return BTStatus.Failure;
      }
      this.current++;
    }
    this.current = 0;
    return BTStatus.Success;
  }

  reset(): void {
    this.current = 0;
    for (const c of this.children) c.reset?.();
  }
}

/** Runs children until one succeeds */
export class Selector implements BTNode {
  private current = 0;
  constructor(private children: BTNode[]) {}

  tick(entity: number, ctx: any): BTStatus {
    while (this.current < this.children.length) {
      const status = this.children[this.current].tick(entity, ctx);
      if (status === BTStatus.Running) return BTStatus.Running;
      if (status === BTStatus.Success) {
        this.current = 0;
        return BTStatus.Success;
      }
      this.current++;
    }
    this.current = 0;
    return BTStatus.Failure;
  }

  reset(): void {
    this.current = 0;
    for (const c of this.children) c.reset?.();
  }
}

/** Evaluates a condition function */
export class Condition implements BTNode {
  constructor(private fn: (entity: number, ctx: any) => boolean) {}

  tick(entity: number, ctx: any): BTStatus {
    return this.fn(entity, ctx) ? BTStatus.Success : BTStatus.Failure;
  }
}

/** Executes an action function */
export class Action implements BTNode {
  constructor(private fn: (entity: number, ctx: any) => BTStatus) {}

  tick(entity: number, ctx: any): BTStatus {
    return this.fn(entity, ctx);
  }
}

/** Waits for a duration (seconds) */
export class Wait implements BTNode {
  private elapsed = 0;
  constructor(private duration: number) {}

  tick(_entity: number, ctx: any): BTStatus {
    this.elapsed += ctx.dt;
    if (this.elapsed >= this.duration) {
      this.elapsed = 0;
      return BTStatus.Success;
    }
    return BTStatus.Running;
  }

  reset(): void { this.elapsed = 0; }
}

/** Repeats a child N times (0 = forever) */
export class Repeater implements BTNode {
  private count = 0;
  constructor(private child: BTNode, private times: number = 0) {}

  tick(entity: number, ctx: any): BTStatus {
    const status = this.child.tick(entity, ctx);
    if (status === BTStatus.Running) return BTStatus.Running;

    this.count++;
    if (this.times > 0 && this.count >= this.times) {
      this.count = 0;
      return BTStatus.Success;
    }

    this.child.reset?.();
    return BTStatus.Running;
  }

  reset(): void {
    this.count = 0;
    this.child.reset?.();
  }
}
