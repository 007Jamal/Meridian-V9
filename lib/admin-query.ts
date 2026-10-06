export function safeSearch(value: string) {
  return value.replace(/[\\%_(),]/g, (c) => `\\${c}`);
}

export function parseLimit(value: string | null, fallback = 50, max = 100) {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), 1), max) : fallback;
}

export function parseOffset(value: string | null) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? Math.max(Math.trunc(n), 0) : 0;
}
