/** "seit 3 Std." / "seit 2 Tagen" – how long a customer has been waiting. */
export function formatWaiting(createdAt: string, now = Date.now()): { text: string; hours: number } {
  const t = Date.parse(createdAt);
  if (!Number.isFinite(t)) return { text: "", hours: 0 };
  const hours = Math.max(0, (now - t) / 3_600_000);
  if (hours < 1) return { text: "seit < 1 Std.", hours };
  if (hours < 24) return { text: `seit ${Math.floor(hours)} Std.`, hours };
  const days = Math.floor(hours / 24);
  return { text: `seit ${days} ${days === 1 ? "Tag" : "Tagen"}`, hours };
}
