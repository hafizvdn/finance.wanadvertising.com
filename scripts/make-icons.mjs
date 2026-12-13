// Rebuilds the app icons from the receipt drawing below: node scripts/make-icons.mjs
// Writes app/icon.svg (browser tab), app/apple-icon.png (iPhone), public/icon-192.png + icon-512.png (Android/PWA), public/favicon.ico.
import sharp from "sharp";
import { writeFileSync } from "node:fs";

// Receipt with a green check, drawn on a 150x150 tile and enlarged 1.25x around the centre so it reads at small sizes.
const receipt = `<g transform="translate(75 75) scale(1.25) translate(-75 -75)">
<path d="M45 28h60v92l-10-8-10 8-10-8-10 8-10-8-10 8z" fill="#fff"/>
<rect x="57" y="44" width="36" height="6" rx="3" fill="#1c1917"/><rect x="57" y="58" width="24" height="6" rx="3" fill="#a8a29e"/>
<circle cx="75" cy="90" r="14" fill="#047857"/><path d="M68 90l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const svg = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150"><rect width="150" height="150" rx="${rx}" fill="#fcbd15"/>${receipt}</svg>`;

writeFileSync("app/icon.svg", svg(34)); // rounded, for browser tabs
const square = (size) => sharp(Buffer.from(svg(0)), { density: 384 }).resize(size, size).png(); // full-bleed: phones round or mask it themselves
await square(180).toFile("app/apple-icon.png");
await square(192).toFile("public/icon-192.png");
await square(512).toFile("public/icon-512.png");

// favicon.ico = a header plus one PNG, which every current browser accepts.
const png = await sharp(Buffer.from(svg(34)), { density: 384 }).resize(48, 48).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); // type icon, 1 image
head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
writeFileSync("public/favicon.ico", Buffer.concat([head, png]));
console.log("icons written");
