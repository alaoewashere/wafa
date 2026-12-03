import type { MetadataRoute } from "next";

export function cardManifest(token: string): MetadataRoute.Manifest {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("Invalid card token");
  const path = `/card/${token}`;
  return {
    id: path,
    name: "Wafa — Loyalty card",
    short_name: "Wafa",
    start_url: path,
    scope: "/card/",
    display: "standalone",
    background_color: "#F2F2F2",
    theme_color: "#F2F2F2",
    icons: [192, 512].map((size) => ({
      src: `/brand/wafa-app-icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose: "any" as const,
    })),
  };
}
