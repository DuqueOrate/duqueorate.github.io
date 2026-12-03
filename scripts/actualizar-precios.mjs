// Actualiza js/precios.js con el precio de venta y la disponibilidad de los productos de Elit.
//
// Lo corre la tarea automática de GitHub (.github/workflows/precios-elit.yml) con estos secretos:
//   ELIT_USER_ID, ELIT_TOKEN  -> Elit, Mi cuenta > Integración API
//   PRECIOS_CONFIG            -> márgenes y redondeo, en JSON (ver docs/PRECIOS.md)
// En el repo público solo queda el precio final y si hay stock: nada de costos, márgenes ni cantidades.

import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const API = process.env.ELIT_API_URL || "https://clientes.elit.com.ar/v1/api/productos";
const SALIDA = "js/precios.js";
const AVISOS = process.env.AVISOS_FILE || "avisos-perdida.txt"; // no se publica: lo usa la tarea para abrir un aviso
const MAX_CAMBIO = 0.35; // si un precio se mueve más que esto de una vez, no se publica y se avisa

const log = (...a) => console.log(...a);
const aviso = (msg) => console.log(`::warning::${msg}`);

export const CONFIG_BASE = {
  markup_default: 0.3,
  markup: {},
  colchon_dolar: 0,
  redondeo: [
    { hasta: 100000, multiplo: 500, restar: 10 }, // 23.817 -> 23.990
    { hasta: null, multiplo: 5000, restar: 0 }, // 229.994 -> 230.000
  ],
};

function leerConfig() {
  const crudo = process.env.PRECIOS_CONFIG;
  if (!crudo) return CONFIG_BASE;
  const c = JSON.parse(crudo);
  return { ...CONFIG_BASE, ...c, markup: { ...(c.markup || {}) } };
}

export function redondear(valor, tramos) {
  const t = tramos.find((x) => x.hasta == null || valor < x.hasta) || tramos[tramos.length - 1];
  return Math.ceil((valor + t.restar) / t.multiplo) * t.multiplo - t.restar;
}

// Igual que redondear, pero hacia abajo: los kits nunca ahorran menos que el descuento prometido.
export function redondearAbajo(valor, tramos) {
  const t = tramos.find((x) => x.hasta == null || valor < x.hasta) || tramos[tramos.length - 1];
  return Math.floor((valor + t.restar) / t.multiplo) * t.multiplo - t.restar;
}

// Precio de un kit: suma de los precios de venta de sus componentes, menos el descuento.
// Devuelve null si a algún componente le falta el precio.
export function precioKit(kit, precioDe, descuento, tramos) {
  let suelto = 0;
  for (const c of kit.componentes || []) {
    const pr = precioDe(c.id);
    if (!(pr > 0)) return null;
    suelto += pr * (c.cantidad || 1);
  }
  if (!suelto) return null;
  return { suelto, precio: redondearAbajo(suelto * (1 - descuento), tramos) };
}

// Costo final en pesos, con IVA e impuestos internos (como monotributista el IVA no se recupera).
// pvp_ars de Elit ya trae impuestos y el dólar del día; si en Elit quedó un markup cargado, se lo sacamos.
export function costoFinal(p) {
  const markupElit = Number(p.markup || 0);
  if (Number(p.pvp_ars) > 0) return Number(p.pvp_ars) / (1 + markupElit / 100);
  const cot = Number(p.moneda) === 2 ? Number(p.cotizacion) : 1;
  return (Number(p.precio) * (1 + Number(p.iva || 0) / 100) + Number(p.impuesto_interno || 0)) * cot;
}

async function consultarElit(idElit) {
  if (process.env.ELIT_MOCK_FILE) {
    const mock = JSON.parse(await readFile(process.env.ELIT_MOCK_FILE, "utf8"));
    return mock[idElit] ?? null;
  }
  const token = (process.env.ELIT_TOKEN || "").trim();
  const res = await fetch(`${API}?limit=1&id=${encodeURIComponent(idElit)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ user_id: Number(String(process.env.ELIT_USER_ID).trim()), token }),
  });
  if (!res.ok) {
    // Mostramos el motivo que da Elit (sin el token, por si lo repitiera)
    let motivo = (await res.text().catch(() => "")).replaceAll(token, "***").replace(/\s+/g, " ").slice(0, 300);
    throw new Error(`Elit respondió ${res.status} para el producto ${idElit}: ${motivo || "(sin detalle)"}`);
  }
  const data = await res.json();
  const lista = Array.isArray(data) ? data : data.resultado || [];
  return lista.find((x) => String(x.id) === String(idElit)) || null;
}

// Lee el valor de "const NOMBRE = ..." de un archivo .js como datos (JSON), sin ejecutar el archivo.
export function extraerConst(src, nombre) {
  const inicio = src.indexOf(`const ${nombre} =`);
  if (inicio < 0) return null;
  let i = src.indexOf("=", inicio) + 1;
  while (/\s/.test(src[i])) i++;
  const abre = src[i], cierra = abre === "[" ? "]" : "}";
  let prof = 0, enTexto = false;
  for (let j = i; j < src.length; j++) {
    const ch = src[j];
    if (enTexto) { if (ch === "\\") j++; else if (ch === '"') enTexto = false; continue; }
    if (ch === '"') enTexto = true;
    else if (ch === abre) prof++;
    else if (ch === cierra && --prof === 0) return JSON.parse(src.slice(i, j + 1));
  }
  return null;
}

async function leerConst(archivo, nombre) {
  try {
    return extraerConst(await readFile(archivo, "utf8"), nombre);
  } catch {
    return null;
  }
}

const DIAS_SIN_STOCK = 10; // pasado este tiempo sin stock, la web lo oculta del todo (ver js/script.js)
const hoy = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // fecha de Argentina

async function main() {
  if (!process.env.ELIT_MOCK_FILE && (!process.env.ELIT_USER_ID || !process.env.ELIT_TOKEN)) {
    aviso("Faltan los secretos ELIT_USER_ID y ELIT_TOKEN: no se actualizó nada. Cargalos en Settings > Secrets and variables > Actions.");
    return;
  }
  if (!process.env.ELIT_MOCK_FILE && !/^\d+$/.test(String(process.env.ELIT_USER_ID).trim())) {
    throw new Error("El secreto ELIT_USER_ID tiene que ser solo el número de usuario de Elit (sin letras, espacios ni el nombre del secreto).");
  }
  let config;
  try {
    config = leerConfig();
  } catch {
    throw new Error("El secreto PRECIOS_CONFIG no es un JSON válido: tiene que empezar con { y terminar con }.");
  }
  const mapa = Object.fromEntries(
    Object.entries(JSON.parse(await readFile("data/elit-productos.json", "utf8"))).filter(([k]) => !k.startsWith("_"))
  );

  // Precio publicado hoy: el de catalogo.js, pisado por el último precios.js
  const anteriores = {};
  const productos = (await leerConst("js/catalogo.js", "PRODUCTS")) || [];
  const kits = (await leerConst("js/catalogo.js", "KITS")) || [];
  [...productos, ...kits].forEach((x) => { if (x.precio != null) anteriores[x.id] = x.precio; });
  const previo = (await leerConst(SALIDA, "PRECIOS_ELIT")) || {};
  // Sin stock: se recuerda desde cuándo, para que la web lo muestre como "Consultar disponibilidad" unos días y después lo oculte
  const sinStock = (id, extra = {}) => ({ precio: anteriores[id] ?? null, stock: false, sinStockDesde: previo[id]?.sinStockDesde || hoy(), ...extra });
  Object.entries(previo).forEach(([id, v]) => { if (v.precio != null) anteriores[id] = v.precio; });

  // Techo de precio por producto (precio de mercado más bajo). Es público: nunca supera el precio que se muestra.
  let techos = {};
  try { techos = JSON.parse(await readFile("data/precios-maximos.json", "utf8")); } catch {}

  const salida = {};
  const costos = {}; // costo de Elit de hoy, solo en memoria: sirve para controlar que los kits no queden a pérdida
  const aPerdida = []; // productos que se ocultan hoy por quedar a pérdida (para avisar)
  let leidos = 0;
  for (const [idWeb, idElit] of Object.entries(mapa)) {
    let p;
    try {
      p = await consultarElit(idElit);
    } catch (e) {
      aviso(`${idWeb}: ${e.message}. Queda como estaba.`);
    }
    if (!p) {
      if (previo[idWeb]) salida[idWeb] = previo[idWeb];
      aviso(`${idWeb}: no se pudo leer el producto ${idElit} de Elit. Queda como estaba.`);
      continue;
    }
    leidos++;
    const antes = anteriores[idWeb] ?? null;
    const costo = costoFinal(p);
    if (!(Number(p.stock_total) > 0) || !(costo > 0)) {
      salida[idWeb] = sinStock(idWeb);
      log(`${idWeb}: sin stock en Elit, se oculta en la web.`);
      continue;
    }
    const markup = config.markup[idWeb] ?? config.markup_default;
    const colchon = Number(p.moneda) === 2 ? Number(config.colchon_dolar || 0) : 0;
    let precio = redondear(costo * (1 + markup) * (1 + colchon), config.redondeo);
    if (Number(techos[idWeb]) > 0 && precio > Number(techos[idWeb])) precio = Number(techos[idWeb]);
    if (antes && Math.abs(precio - antes) / antes > MAX_CAMBIO && process.env.FORZAR !== "true") {
      aviso(`${idWeb}: pasaría de $${antes} a $${precio} (más de ${MAX_CAMBIO * 100}%). Queda $${antes}. Si está bien, corré la tarea a mano con "forzar".`);
      precio = antes;
    }
    // Si con el precio que queda (por el techo o el freno) Elit nos cobra más de lo que vendemos, se oculta.
    if (precio <= costo) {
      salida[idWeb] = { precio: antes, stock: false, motivo: "perdida" };
      aviso(`${idWeb}: con $${precio} quedaría a pérdida (Elit subió el costo). Se oculta en la web hasta revisar el techo.`);
      if (previo[idWeb]?.stock !== false) aPerdida.push(idWeb);
      continue;
    }
    costos[idWeb] = costo;
    salida[idWeb] = { precio, stock: true };
    log(`${idWeb}: $${antes ?? "-"} -> $${precio}`);
  }

  if (!leidos) throw new Error("No se pudo leer ningún producto de Elit. Revisá el token o si cambió la API.");

  // Kits: suma de los precios de venta de sus componentes menos el descuento (data/kits.json o PRECIOS_CONFIG.descuento_kits).
  // Si algún componente no tiene stock, el kit se oculta; si con el descuento queda debajo del costo, también, y se avisa.
  let descuento = 0.05;
  try { descuento = Number(JSON.parse(await readFile("data/kits.json", "utf8")).descuento) || descuento; } catch {}
  if (config.descuento_kits != null) descuento = Number(config.descuento_kits);
  const precioDe = (id) => salida[id]?.precio ?? anteriores[id] ?? null;
  for (const kit of kits) {
    const comps = kit.componentes || [];
    if (comps.some((c) => salida[c.id]?.stock === false)) {
      salida[kit.id] = { precio: anteriores[kit.id] ?? null, stock: false, motivo: "componente" };
      log(`${kit.id}: algún componente sin stock, se oculta.`);
      continue;
    }
    const calc = precioKit(kit, precioDe, descuento, config.redondeo);
    if (!calc) { aviso(`${kit.id}: falta el precio de algún componente. Queda como estaba.`); continue; }
    const conCosto = comps.every((c) => costos[c.id] > 0);
    const costoKit = conCosto ? comps.reduce((a, c) => a + costos[c.id] * (c.cantidad || 1), 0) : null;
    if (costoKit != null && calc.precio <= costoKit) {
      salida[kit.id] = { precio: anteriores[kit.id] ?? null, stock: false, motivo: "perdida" };
      aviso(`${kit.id}: con ${Math.round(descuento * 100)}% de descuento ($${calc.precio}) quedaría a pérdida. Se oculta.`);
      if (previo[kit.id]?.stock !== false) aPerdida.push(kit.id);
      continue;
    }
    salida[kit.id] = { precio: calc.precio, stock: true };
    log(`${kit.id}: suelto $${calc.suelto} -> kit $${calc.precio}`);
  }

  const ordenado = Object.fromEntries(Object.keys(salida).sort().map((k) => [k, salida[k]]));
  await writeFile(
    SALIDA,
    "// GENERADO AUTOMÁTICAMENTE con datos de Elit (scripts/actualizar-precios.mjs). No editar a mano.\n" +
      "// Pisa el precio y la disponibilidad de catalogo.js para los productos que vienen de Elit.\n" +
      `const PRECIOS_ELIT = ${JSON.stringify(ordenado, null, 2)};\n`
  );
  log(`Listo: ${Object.keys(ordenado).length} productos en ${SALIDA}.`);
  if (aPerdida.length) await writeFile(AVISOS, aPerdida.join("\n") + "\n");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`::error::${e.message}`);
    process.exit(1);
  });
}
