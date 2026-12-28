export type PublicContentWindow = { page: number; start: number; visibleCount: number; queryEnd: number };

export function publicContentPage(rawPage: string | string[] | undefined) {
  const value = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  if (!value || !/^[1-9]\d{0,4}$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page <= 10000 ? page : 1;
}

export function publicContentWindow(page: number, pageSize: number, firstPageReserved = 0): PublicContentWindow {
  const initial = Math.max(0, Math.min(firstPageReserved, pageSize - 1));
  const visibleCount = page === 1 ? pageSize - initial : pageSize;
  const start = page === 1 ? 0 : pageSize - initial + (page - 2) * pageSize;
  return { page, start, visibleCount, queryEnd: start + visibleCount };
}
