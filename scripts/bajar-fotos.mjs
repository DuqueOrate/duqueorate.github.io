// Baja de Elit las fotos de data/fotos-elit.json que todavía no estén en img/productos.
import { readFile, writeFile, access } from "node:fs/promises";

const lista = JSON.parse(await readFile("data/fotos-elit.json", "utf8"));
for (const [base, urls] of Object.entries(lista)) {
  if (base.startsWith("_")) continue;
  for (const [i, url] of urls.entries()) {
    const destino = `img/productos/${base}_${i + 1}.webp`;
    try { await access(destino); continue; } catch {}
    const res = await fetch(url);
    if (!res.ok) { console.log(`::warning::No se pudo bajar ${url} (${res.status})`); continue; }
    await writeFile(destino, Buffer.from(await res.arrayBuffer()));
    console.log(`Foto nueva: ${destino}`);
  }
}
