// A small in-memory limit on messages per visitor, so one person (or a bot)
// can't flood the assistant. Use a shared store such as Redis when running
// more than one server.
const hits = new Map<string, number[]>();

export function allow(key: string, max = 20, windowMs = 60_000, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
