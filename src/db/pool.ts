import { Pool, type PoolConfig } from "pg";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function createPgPool(rawUrl: string, caCert?: string): Pool {
  const parsedUrl = new URL(rawUrl);
  const isLocalHost = LOCAL_HOSTS.has(parsedUrl.hostname);

  const config: PoolConfig = {
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
  };

  if (caCert) {
    // pg-connection-string merges URL sslmode over Pool's ssl option,
    // so strip sslmode/uselibpqcompat when enforcing a custom CA bundle.
    parsedUrl.searchParams.delete("sslmode");
    parsedUrl.searchParams.delete("uselibpqcompat");
    config.connectionString = parsedUrl.toString();
    config.ssl = {
      ca: caCert.replace(/\\n/g, "\n"),
      rejectUnauthorized: true,
    };
  } else {
    if (!isLocalHost) {
      parsedUrl.searchParams.set("uselibpqcompat", "true");
      parsedUrl.searchParams.set("sslmode", "require");
    }
    config.connectionString = parsedUrl.toString();
  }

  return new Pool(config);
}
