// Génère les icônes PWA (192/512, maskable, apple-touch) depuis un SVG original.
import sharp from "sharp";
import fs from "node:fs";

const svg = (pad: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><radialGradient id="g" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#7a0b13"/><stop offset="1" stop-color="#070807"/></radialGradient></defs>
  <rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - pad * 2) / 512})">
    <path d="M120 130h272v62L226 330h166v52H120v-62l166-138H120z" fill="#7dff2e"/>
    <path d="M150 382v40a12 12 0 0024 0v-40zM250 382v70a12 12 0 0024 0v-70zM340 382v30a12 12 0 0024 0v-30z" fill="#c1121f"/>
  </g></svg>`;

fs.mkdirSync("public/icons", { recursive: true });
const out = async (name: string, size: number, pad: number) =>
  sharp(Buffer.from(svg(pad))).resize(size, size).png().toFile(`public/icons/${name}`);

await out("icon-192.png", 192, 0);
await out("icon-512.png", 512, 0);
await out("icon-maskable-512.png", 512, 70); // zone de sécurité maskable
await out("apple-touch-icon.png", 180, 0);
console.log("Icônes générées.");
