/**
 * PlayerProfile - In-memory player data: money, factories, storeId, lastSeen
 */

export interface PlayerProfileData {
  name: string;
  money: number;
  storeId: number;
  lastSeen: number;
  online: boolean;
  clientId: number;
}

export class PlayerProfileStore {
  private profiles = new Map<string, PlayerProfileData>();
  private nextStoreId = 1;

  getOrCreate(name: string): PlayerProfileData {
    let profile = this.profiles.get(name);
    if (!profile) {
      profile = {
        name,
        money: 10000,
        storeId: this.nextStoreId++,
        lastSeen: Date.now(),
        online: false,
        clientId: 0,
      };
      this.profiles.set(name, profile);
    }
    return profile;
  }

  get(name: string): PlayerProfileData | undefined {
    return this.profiles.get(name);
  }

  setOnline(name: string, clientId: number): void {
    const p = this.profiles.get(name);
    if (p) {
      p.online = true;
      p.clientId = clientId;
      p.lastSeen = Date.now();
    }
  }

  setOffline(name: string): void {
    const p = this.profiles.get(name);
    if (p) {
      p.online = false;
      p.lastSeen = Date.now();
    }
  }

  getOnlinePlayers(): PlayerProfileData[] {
    return Array.from(this.profiles.values()).filter(p => p.online);
  }

  getAllProfiles(): PlayerProfileData[] {
    return Array.from(this.profiles.values());
  }
}
