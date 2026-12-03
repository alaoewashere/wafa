export function validGoogleMapsUrl(value: string): boolean {
  if (!value) return true;
  if (value.length > 2048 || /\s/.test(value)) return false;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return false;
    return (
      (u.hostname === "maps.app.goo.gl" && u.pathname.length > 1) ||
      (u.hostname === "goo.gl" && u.pathname.startsWith("/maps/")) ||
      (["google.com", "www.google.com"].includes(u.hostname) &&
        /^\/maps(?:\/|$)/.test(u.pathname)) ||
      u.hostname === "maps.google.com" ||
      (u.hostname === "search.google.com" &&
        u.pathname === "/local/writereview" &&
        !!u.search) ||
      (u.hostname === "g.page" && u.pathname.length > 1)
    );
  } catch {
    return false;
  }
}
