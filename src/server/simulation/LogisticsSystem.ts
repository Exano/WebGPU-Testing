/**
 * LogisticsSystem - Truck delivery timers, route scheduling
 */

export interface DeliveryRoute {
  productId: number;
  quantity: number;
  timeRemaining: number;
  destination: string;
}

export class LogisticsSystem {
  private routes: DeliveryRoute[] = [];
  private deliveryTime = 30; // seconds

  scheduleDelivery(productId: number, quantity: number, destination: string): void {
    this.routes.push({
      productId,
      quantity,
      timeRemaining: this.deliveryTime,
      destination,
    });
  }

  tick(dt: number): DeliveryRoute[] {
    const completed: DeliveryRoute[] = [];

    for (let i = this.routes.length - 1; i >= 0; i--) {
      this.routes[i].timeRemaining -= dt;
      if (this.routes[i].timeRemaining <= 0) {
        completed.push(this.routes[i]);
        this.routes.splice(i, 1);
      }
    }

    return completed;
  }

  getPendingCount(): number {
    return this.routes.length;
  }
}
