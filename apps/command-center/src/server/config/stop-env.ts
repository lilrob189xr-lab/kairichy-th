/** Reads only the stop flag, so stopping never depends on the other secrets being valid. */
export function loadEnvLenient(source: Record<string, string | undefined>): { globalStop: boolean } {
  const v = (source.GLOBAL_STOP ?? "").trim().toLowerCase();
  return { globalStop: v === "1" || v === "true" || v === "yes" || v === "on" };
}
