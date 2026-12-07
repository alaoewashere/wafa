import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { resolveStampIconKey, type StampIconKey } from "./stamp-icons";

const stampArtwork: Record<StampIconKey, string> = {
  scissors:
    '<circle cx="-12" cy="-12" r="7"/><circle cx="-12" cy="12" r="7"/><path d="m-6-7 25 24M-6 7 19-17"/>',
  coffee:
    '<path d="M-14-7h24v12a10 10 0 0 1-10 10h-4A10 10 0 0 1-14 5zM10-3h4a6 6 0 0 1 0 12h-5M-19 20h38M-6-13v-5m8 5v-5"/>',
  flower:
    '<circle cx="0" cy="0" r="5"/><path d="M0-6c-9-3-9-16 0-16s9 13 0 16zm6 6c3-9 16-9 16 0s-13 9-16 0zm-6 6c9 3 9 16 0 16s-9-13 0-16zm-6-6c-3 9-16 9-16 0s13-9 16 0z"/>',
  star: '<path d="m0-22 6.5 14 15 1.8-11 10.3 3 15L0 11.5-13.5 19l3-15L-21.5-6.2l15-1.8z"/>',
  heart:
    '<path d="M0 19S-21 7-21-6c0-9 12-13 21-2C9-19 21-15 21-6 21 7 0 19 0 19z"/>',
  paw: '<ellipse cx="0" cy="9" rx="12" ry="10"/><ellipse cx="-15" cy="-9" rx="5" ry="7"/><ellipse cx="-5" cy="-16" rx="5" ry="7"/><ellipse cx="6" cy="-16" rx="5" ry="7"/><ellipse cx="16" cy="-9" rx="5" ry="7"/>',
};

export async function walletArtwork(
  stamps: number,
  rewardStamps: number,
  rtl: boolean,
  iconKey: StampIconKey | string | null = "scissors",
) {
  const stampIcon = resolveStampIconKey(iconKey);
  const cat = await sharp(
    await readFile(join(process.cwd(), "public/brand/wafa-cat.webp")),
  )
    .resize(180, 130, { fit: "contain", background: "#252525" })
    .png()
    .toBuffer();
  const count = Math.max(1, Math.floor(rewardStamps));
  const gap = count === 1 ? 0 : Math.min(120, 600 / (count - 1));
  const radius = count === 1 ? 48 : Math.min(48, (gap - 8) / 2);
  const circles = Array.from({ length: count }, (_, i) => {
    const centeredX = 375 + (i - (count - 1) / 2) * gap;
    const x = rtl ? 750 - centeredX : centeredX;
    const filled = i < stamps;
    const icon =
      i === count - 1 && stamps < count
        ? '<rect x="-15" y="-6" width="30" height="25" rx="2"/><path d="M-19-6v-8h38v8M0-14v33M0-14c-22 0-18-20-8-12L0-14c22 0 18-20 8-12Z"/>'
        : stampArtwork[stampIcon];
    const scale = radius / 48;
    return `<g transform="translate(${x} 205)"><circle r="${radius}" fill="${filled ? "#e63d3a" : "#131313"}" stroke="${filled ? "#e63d3a" : "#888"}" stroke-width="2" ${filled ? "" : 'stroke-dasharray="5 4"'}/><g transform="scale(${scale})" fill="none" stroke="${filled ? "#131313" : "#f2f2f2"}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${icon}</g></g>`;
  }).join("");
  const base = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="288"><rect width="750" height="288" fill="#131313"/><rect x="24" y="8" width="702" height="140" rx="24" fill="#252525"/>${circles}</svg>`,
  );
  const strip = await sharp(base)
    .composite([{ input: cat, left: 285, top: 12 }])
    .png()
    .toBuffer();
  const logo = await sharp(
    await readFile(join(process.cwd(), "public/brand/wafa-cat-logo-light.svg")),
  )
    .resize(300, 90, { fit: "inside" })
    .png()
    .toBuffer();
  return {
    "strip@2x.png": strip,
    "strip.png": await sharp(strip).resize(375, 144).png().toBuffer(),
    "logo@2x.png": logo,
    "logo.png": await sharp(logo).resize({ width: 150 }).png().toBuffer(),
  };
}
