// Baixa as fotos do quarto do CDN do Framer para public/room/, para o site não depender do Framer.
// Uso: npm run baixar-fotos  (depois troque FOTOS_LOCAIS para true em lib/crt-config.ts)
import { mkdir, writeFile } from "node:fs/promises";

const CDN = "https://framerusercontent.com/images/";
const fotos = [
  ["U3De1zTwfNrJRGsxGyoZmE2ExE0.webp", "room-afternoon"],
  ["xw4hpjguEI0mWyEfmQkBn5truA.webp", "room-afternoon-glass-light"],
];

await mkdir(new URL("../public/room/", import.meta.url), { recursive: true });
for (const [arquivo, nome] of fotos) {
  for (const largura of [1024, 2048, 4096, 0]) {
    const url = CDN + arquivo + (largura ? `?scale-down-to=${largura}` : "");
    const destino = `${nome}${largura ? "-" + largura : ""}.webp`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Falhou ${url}: HTTP ${r.status}`);
    await writeFile(new URL(`../public/room/${destino}`, import.meta.url), Buffer.from(await r.arrayBuffer()));
    console.log("ok", destino);
  }
}
console.log("Pronto. Agora troque FOTOS_LOCAIS para true em lib/crt-config.ts");
