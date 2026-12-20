import "server-only";

/**
 * Read-only data for public pages: if the database is missing, unreachable or not
 * migrated, log the reason (server logs only) and render with a safe fallback instead
 * of failing the whole storefront. Never use this for writes or anything money-related.
 */
export async function readOr<T>(label: string, fallback: T, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (err) {
    const reason = err instanceof Error ? err.message.split("\n")[0] : String(err);
    console.error(`[db] ${label} unavailable, serving fallback: ${reason}`);
    return fallback;
  }
}
