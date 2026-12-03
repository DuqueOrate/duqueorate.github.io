// Baja de Elit las fotos de data/fotos-elit.json que todavía no estén en img/productos.
// Solo acepta imágenes de verdad, y las achica a 800 px como máximo para que la web cargue rápido.
import { readFile, writeFile, access } from "node:fs/promises";
import sharp from "sharp";

const MAX_LADO = 800;
const lista = JSON.parse(await readFile("data/fotos-elit.json", "utf8"));
for (const [base, urls] of Object.entries(lista)) {
  if (base.startsWith("_")) continue;
  for (const [i, url] of urls.entries()) {
    const destino = `img/productos/${base}_${i + 1}.webp`;
    try { await access(destino); continue; } catch {}
    if (!/^https:\/\/images\.elit\.com\.ar\//.test(url)) { console.log(`::warning::${url} no es una foto de Elit, se saltea`); continue; }
    const res = await fetch(url);
    if (!res.ok) { console.log(`::warning::No se pudo bajar ${url} (${res.status})`); continue; }
    if (!String(res.headers.get("content-type") || "").startsWith("image/")) { console.log(`::warning::${url} no devolvió una imagen, se saltea`); continue; }
    try {
      const webp = await sharp(Buffer.from(await res.arrayBuffer()))
        .resize({ width: MAX_LADO, height: MAX_LADO, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      await writeFile(destino, webp);
      console.log(`Foto nueva: ${destino}`);
    } catch (e) {
      console.log(`::warning::${url} no se pudo leer como imagen (${e.message}), se saltea`);
    }
  }
}
