/**
 * TokenAuth - Username -> UUID token, reconnect support
 */

export class TokenAuth {
  private tokenToName = new Map<string, string>();
  private nameToToken = new Map<string, string>();

  /** Generate or retrieve existing token for username */
  authenticate(name: string): string {
    const existing = this.nameToToken.get(name);
    if (existing) return existing;

    const token = crypto.randomUUID();
    this.tokenToName.set(token, name);
    this.nameToToken.set(name, token);
    return token;
  }

  /** Validate a token, returns username or null */
  validate(token: string): string | null {
    return this.tokenToName.get(token) ?? null;
  }

  /** Remove auth entry */
  revoke(name: string): void {
    const token = this.nameToToken.get(name);
    if (token) {
      this.tokenToName.delete(token);
      this.nameToToken.delete(name);
    }
  }

  getNameByToken(token: string): string | null {
    return this.tokenToName.get(token) ?? null;
  }
}
