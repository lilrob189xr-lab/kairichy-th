import type { Store } from "../store/store";
import { loadEnvLenient } from "../config/stop-env";

/**
 * Global emergency STOP. Fail-closed: if the setting cannot be read, treat as stopped.
 * The GLOBAL_STOP env var wins over the database so a stop works even if the DB is unreachable.
 */
export async function isStopped(store: Store, orgId: string, envSource: Record<string, string | undefined> = process.env): Promise<boolean> {
  if (loadEnvLenient(envSource).globalStop) return true;
  try {
    const v = await store.getSetting(orgId, "global_stop");
    return v === true;
  } catch {
    return true;
  }
}
