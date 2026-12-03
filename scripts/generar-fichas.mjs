// Arma una página chiquita por producto y por kit en p/<nombre>.html, solo para que al compartir el link
// (WhatsApp, Instagram, Facebook) se vea la foto, el nombre y el precio. Quien la abre va directo a la ficha en la web.
// También arma la foto para compartir (img/og/<id>.jpg) y el sitemap.xml. Lo corre la tarea diaria.
import { readFile, writeFile, mkdir, access, readdir, rm } from "node:fs/promises";
import sharp from "sharp";
import { extraerConst } from "./actualizar-precios.mjs";

const BASE = "https://duqueorate.github.io/";
export const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const precioTxt = (p) => (p == null ? "Consultar precio" : `$${p.toLocaleString("es-AR")}`);

const cat = await readFile("js/catalogo.js", "utf8");
const productos = extraerConst(cat, "PRODUCTS") || [];
const kits = extraerConst(cat, "KITS") || [];
let precios = {};
try { precios = extraerConst(await readFile("js/precios.js", "utf8"), "PRECIOS_ELIT") || {}; } catch {}

const visibles = [...productos.filter((p) => p.mostrar !== false), ...kits]
  .filter((x) => !(precios[x.id]?.stock === false && precios[x.id]?.motivo));

await mkdir("p", { recursive: true });
await mkdir("img/og", { recursive: true });
const hechas = new Set();
for (const x of visibles) {
  const s = slug(x.nombre);
  const precio = precios[x.id]?.precio ?? x.precio;
  const fotoBase = (x.fotos || [])[0];
  let og = "img/compartir.png";
  if (fotoBase) {
    const destino = `img/og/${x.id}.jpg`;
    try {
      await access(destino);
      og = destino;
    } catch {
      try {
        await sharp(fotoBase)
          .resize(600, 600, { fit: "contain", background: "#ffffff" })
          .flatten({ background: "#ffffff" })
          .jpeg({ quality: 82 })
          .toFile(destino);
        og = destino;
      } catch (e) {
        console.log(`::warning::No se pudo armar la foto para compartir de ${x.id}: ${e.message}`);
      }
    }
  }
  const desc = `${precioTxt(precio)}. ${x.detalle || ""} Entrega en San Miguel y alrededores.`.trim();
  const destinoWeb = `${BASE}#p-${s}`;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(x.nombre)} | Duque Orate</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${BASE}p/${s}.html">
<meta property="og:type" content="product">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="Duque Orate">
<meta property="og:title" content="${esc(x.nombre)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${BASE}p/${s}.html">
<meta property="og:image" content="${BASE}${og}">
<meta name="twitter:card" content="summary">
<meta http-equiv="refresh" content="0; url=${esc(destinoWeb)}">
<link rel="icon" type="image/png" href="../img/favicon.png">
<style>body{font-family:system-ui,sans-serif;background:#F2EBDD;color:#12201A;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px;text-align:center}a{color:#1F5C45;font-weight:700}</style>
</head>
<body>
<p>Abriendo <a href="${esc(destinoWeb)}">${esc(x.nombre)}</a> en Duque Orate…</p>
<script>location.replace(${JSON.stringify(destinoWeb)});</script>
</body>
</html>
`;
  await writeFile(`p/${s}.html`, html);
  hechas.add(`${s}.html`);
}

// Saca las páginas de productos que ya no están en la web
for (const f of await readdir("p")) {
  if (f.endsWith(".html") && !hechas.has(f)) await rm(`p/${f}`);
}

const urls = [BASE, ...[...hechas].sort().map((f) => `${BASE}p/${f}`)];
await writeFile(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>
`
);
console.log(`Fichas para compartir: ${hechas.size} páginas.`);
