export function publicAppUrl() {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" || url.protocol === "http:")
        return url.origin;
    } catch {
      // Fall back to the active Vercel deployment below.
    }
  }
  const deployment = process.env.VERCEL_URL?.trim();
  return deployment
    ? "https://" + deployment.replace(/^https?:\/\//, "").replace(/\/+$/, "")
    : "";
}
