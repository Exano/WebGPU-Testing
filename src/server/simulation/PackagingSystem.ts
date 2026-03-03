/**
 * PackagingSystem - Batch products into shipments
 */

export interface Shipment {
  productId: number;
  quantity: number;
  ready: boolean;
}

export class PackagingSystem {
  private shipments: Shipment[] = [];
  private batchSize = 10;

  /** Queue products for packaging */
  addProducts(productId: number, quantity: number): void {
    let remaining = quantity;
    while (remaining > 0) {
      const qty = Math.min(remaining, this.batchSize);
      this.shipments.push({ productId, quantity: qty, ready: false });
      remaining -= qty;
    }
  }

  /** Tick packaging - marks shipments as ready */
  tick(_dt: number): void {
    for (const s of this.shipments) {
      if (!s.ready) {
        s.ready = true; // Instant packaging for now
      }
    }
  }

  /** Get and remove ready shipments */
  getReadyShipments(): Shipment[] {
    const ready = this.shipments.filter(s => s.ready);
    this.shipments = this.shipments.filter(s => !s.ready);
    return ready;
  }
}
