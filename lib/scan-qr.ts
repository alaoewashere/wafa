export function customerStampPath(value: string, allowedOrigins: string[]) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!allowedOrigins.includes(url.origin) || url.search || url.hash)
    return null;
  const match = /^\/s\/([a-f0-9]{64})\/?$/.exec(url.pathname);
  return match ? `/s/${match[1]}` : null;
}
