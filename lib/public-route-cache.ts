const publicListPaths = new Set(["/blog", "/portfolio"]);

export function isPublicListPath(pathname: string) {
  return publicListPaths.has(pathname);
}

export function publicListCacheControl(pathname: string, search: string) {
  if (!isPublicListPath(pathname) || search !== "") return null;
  return "public, s-maxage=300, stale-while-revalidate=60";
}
