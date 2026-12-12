export type Config = {
  port: number;
  /** ':memory:' in tests. */
  dbPath: string;
  /** Adds a fictitious community, so a presentation has averages to show. Never on in production. */
  demoMode: boolean;
  /** Believe X-Forwarded-For. Only behind a proxy we control. */
  trustProxy: boolean;
};

function flag(value: string | undefined): boolean {
  return value === '1' || value === 'true';
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return {
    port: Number(env['PORT'] ?? 8787),
    dbPath: env['DB_PATH'] ?? './data/leite-contado.db',
    demoMode: flag(env['DEMO_MODE']),
    trustProxy: flag(env['TRUST_PROXY']),
  };
}
