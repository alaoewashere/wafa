import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export async function walletArtwork(
  stamps: number,
  rewardStamps: number,
  rtl: boolean,
) {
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
        : '<circle cx="-12" cy="-12" r="7"/><circle cx="-12" cy="12" r="7"/><path d="m-6-7 25 24M-6 7 19-17"/>';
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
