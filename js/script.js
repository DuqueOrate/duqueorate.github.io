// ====== CONFIGURACIÓN: editá solo esta parte para empezar ======
const CONFIG = {
  // Número con código de país, sin + ni espacios. Ej Argentina móvil: 5491123456789
  whatsapp: "5491178142528",
  claveCarrito: "duque-orate-carrito", // nombre con el que se guarda el pedido en el navegador
  claveModo: "duque-orate-modo", // recuerda si la persona eligió "Casa / Estudio" o "Empresas"
  // Barra de confianza de arriba: sumá, sacá o cambiá frases. En celulares solo se ve la primera. Vacío ([]) = sin barra.
  promo: ["Productos nuevos, en caja original", "Retiro sin costo en San Miguel", "Atención por WhatsApp todos los días"],
  // Mensajes que se cargan solos al tocar WhatsApp, según el modo elegido arriba
  mensajesWhatsapp: {
    casa: "¡Hola! Me interesa un producto de Duque Orate y tengo algunas consultas. ¿Me pasan más información?",
    empresas: "¡Hola! Quiero equipar puestos de trabajo de mi empresa. ¿Me pasan una cotización?",
  },
  // Frases que se alternan en la pestaña del navegador cuando la persona se va a otra pestaña.
  // Sumá, sacá o cambiá las que quieras. Lista vacía ([]) = sin efecto.
  titulosPestana: [
    "El nombre es medio loco. La forma de trabajar, no.",
    "Duque Orate, tecnología con criterio",
    "¿Te ayudamos a elegir? Escribinos",
  ],
  maxPorItem: 99,
  // Analítica (Google Analytics 4). Pegá acá el "ID de medición" (empieza con G-). Vacío = no se mide nada.
  ga4: "G-ZQ63L2NZ89",
  // Productos sin stock: se muestran como "Consultar disponibilidad" hasta este límite; el resto se oculta
  sinStockMax: 3, // como máximo, cuántos a la vez
  sinStockDias: 10, // pasados estos días sin stock, se ocultan del todo
  // Descuento de los kits si todavía no llegó el precio de la tarea diaria (el oficial lo calcula el motor de precios)
  descuentoKits: 0.08,
  // Datos legales del pie. cuit vacío = no se muestra esa línea.
  cuit: "",
  factura: "Factura electrónica en todas las compras",
  // Data Fiscal de ARCA: pegá el link y la imagen del QR que te da ARCA. Vacío = no se muestra.
  dataFiscal: { link: "http://qr.afip.gob.ar/?qr=TDhpG-NNVMKEGHP-Psn9XA,,", imagen: "https://www.afip.gob.ar/images/f960/DATAWEB.jpg" },
};

// Zonas de entrega. costo: número en pesos, 0 = gratis, null = "A coordinar".
const ZONAS = [
  { id: "retiro", nombre: "Retiro en San Miguel", costo: 0 },
  { id: "san-miguel", nombre: "Envío en San Miguel", costo: null },
  { id: "malvinas", nombre: "Envío en Malvinas Argentinas", costo: null },
  { id: "alrededores", nombre: "Envío a localidades cercanas", costo: null },
];

// PRODUCTS y KITS ahora se cargan desde catalogo.js, que se genera con la planilla de productos.
// ================================================================

// Precios y stock de Elit (js/precios.js, lo actualiza una tarea automática todos los días).
// Pisa el precio de catalogo.js; si Elit no tiene stock, el producto se oculta, y también los kits que lo usan.
// Sin stock: los más recientes (hasta CONFIG.sinStockMax y CONFIG.sinStockDias) quedan como "Consultar disponibilidad";
// los demás, los que quedaron a pérdida y los kits con algún componente sin stock se ocultan.
const redondearAbajo = (v) => (v < 100000 ? Math.floor((v + 10) / 500) * 500 - 10 : Math.floor(v / 5000) * 5000);
(function aplicarPreciosElit() {
  const elit = typeof PRECIOS_ELIT === "undefined" ? {} : PRECIOS_ELIT;
  const sinStock = new Set();
  const consultables = [];
  const diasDesde = (f) => (f ? (Date.now() - new Date(f + "T12:00:00-03:00")) / 864e5 : Infinity);
  PRODUCTS.forEach((p) => {
    const e = elit[p.id];
    if (!e) return;
    if (e.precio != null) p.precio = e.precio;
    if (e.stock === false) {
      sinStock.add(p.id);
      if (!e.motivo && p.mostrar !== false && diasDesde(e.sinStockDesde) <= CONFIG.sinStockDias) consultables.push([p, e.sinStockDesde]);
    }
  });
  consultables.sort((a, b) => (b[1] || "").localeCompare(a[1] || ""));
  const mostrarSinStock = new Set(consultables.slice(0, CONFIG.sinStockMax).map(([p]) => p.id));
  const quitar = (lista, debeIrse) => {
    for (let i = lista.length - 1; i >= 0; i--) if (debeIrse(lista[i])) lista.splice(i, 1);
  };
  PRODUCTS.forEach((p) => { if (mostrarSinStock.has(p.id)) p.sinStock = true; });
  quitar(PRODUCTS, (p) => sinStock.has(p.id) && !mostrarSinStock.has(p.id));
  quitar(KITS, (k) => elit[k.id]?.stock === false || (k.componentes || []).some((c) => sinStock.has(c.id)));
  // Kits: precio de la tarea diaria (suma de componentes menos el descuento); si todavía no está, se calcula acá igual.
  const precioDe = (id) => (PRODUCTS.find((x) => x.id === id) || {}).precio;
  KITS.forEach((k) => {
    const comps = k.componentes || [];
    const suelto = comps.reduce((a, c) => a + (precioDe(c.id) || NaN) * (c.cantidad || 1), 0);
    if (!(suelto > 0)) return;
    k.precio = elit[k.id]?.precio ?? redondearAbajo(suelto * (1 - CONFIG.descuentoKits));
    if (suelto > k.precio) k.suelto = suelto;
  });
  // Los sin stock van al final de la grilla
  PRODUCTS.sort((a, b) => (a.sinStock ? 1 : 0) - (b.sinStock ? 1 : 0));
})();

// Productos con "mostrar": false solo existen como parte de un kit: no tienen tarjeta propia ni filtro.
const SOLO_EN_KITS = PRODUCTS.filter((p) => p.mostrar === false);
for (let i = PRODUCTS.length - 1; i >= 0; i--) if (PRODUCTS[i].mostrar === false) PRODUCTS.splice(i, 1);

// Nombre visible de cada filtro. Solo aparecen los filtros que tienen al menos un producto cargado.
const NOMBRES_FILTRO = { teclado: "Teclados", mouse: "Mouses", auriculares: "Auriculares", webcam: "Webcams", monitor: "Monitores", parlante: "Parlantes", pendrive: "Pendrives", impresoras: "Impresoras", otros: "Otros" };
const USOS = { todos: "Todos" };
Object.keys(NOMBRES_FILTRO).forEach((k) => {
  if (PRODUCTS.some((p) => (p.categorias || []).includes(k))) USOS[k] = NOMBRES_FILTRO[k];
});
const CATALOGO = [...PRODUCTS, ...SOLO_EN_KITS, ...KITS]; // para buscar un ítem por su id
const PRODUCTOS_VISIBLES = 8; // cuántas tarjetas se muestran antes de necesitar "ver más"
const KITS_VISIBLES = 4; // ídem para kits
const BENTO_PRODUCTOS = 4; // productos en la portada: primero los marcados "Destacado"/"En portada", después se completa con el resto
let modo = "casa"; // "casa" o "empresas", lo cambia el selector del header
let filtroActual = "todos";
let productosExpandido = false;
let kitsExpandido = false;
let carrito = {}; // formato: { "id-del-producto": cantidad }. Se carga en DOMContentLoaded

const $ = (sel) => document.querySelector(sel);
// Analítica: no hace nada si CONFIG.ga4 está vacío
function evento(nombre, datos = {}) {
  try { if (window.gtag) window.gtag("event", nombre, datos); } catch (err) { /* sin analítica */ }
}
function iniciarAnalitica() {
  if (!/^G-[A-Z0-9]+$/.test(CONFIG.ga4)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4}`;
  document.head.append(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", CONFIG.ga4);
}
const waLink = (texto) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
const formatoPrecio = (p) => (p == null ? "Consultar precio" : `$${p.toLocaleString("es-AR")}`);
// Precio que se muestra en tarjetas: en modo Empresas aclara que es por unidad
const precioVisible = (item) => formatoPrecio(item.precio) + (modo === "empresas" && item.precio != null ? " c/u" : "");
const buscar = (id) => CATALOGO.find((x) => x.id === id);
const zonaActual = () => ZONAS.find((z) => z.id === $("#cart-zona").value) || ZONAS[0];
const textoCosto = (z) => (z.costo == null ? "A coordinar por WhatsApp" : z.costo === 0 ? "Sin costo" : formatoPrecio(z.costo));

// ---------- Carrito: datos ----------
function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CONFIG.claveCarrito)) || {};
    // descarta ids que ya no existen en el catálogo
    return Object.fromEntries(Object.entries(guardado).filter(([id, q]) => buscar(id) && !buscar(id).sinStock && q > 0));
  } catch (err) {
    console.warn("No se pudo leer el carrito guardado:", err);
    return {}; // si el navegador bloquea el almacenamiento, arranca vacío
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CONFIG.claveCarrito, JSON.stringify(carrito));
  } catch (err) {
    console.warn("No se pudo guardar el carrito:", err);
  }
}

function cambiarCantidad(id, delta) {
  const nueva = Math.min(CONFIG.maxPorItem, (carrito[id] || 0) + delta);
  if (nueva <= 0) delete carrito[id];
  else carrito[id] = nueva;
  guardarCarrito();
  renderCarrito();
  if (delta > 0) {
    const b = $("#cart-btn");
    b.classList.add("bump");
    setTimeout(() => b.classList.remove("bump"), 250);
  }
}

function totalUnidades() {
  return Object.values(carrito).reduce((a, b) => a + b, 0);
}

// Devuelve el total solo si TODOS los ítems tienen precio; si no, null
function calcularTotal() {
  let total = 0;
  for (const [id, q] of Object.entries(carrito)) {
    const { precio } = buscar(id);
    if (precio == null) return null;
    total += precio * q;
  }
  return total;
}

// ---------- Tarjetas de productos y kits ----------
// Fotos de un ítem: las propias o, si es un kit sin fotos, la primera de cada componente
function fotosDe(item) {
  if (item.fotos && item.fotos.length) return item.fotos;
  return (item.componentes || []).map((c) => (buscar(c.id) || {}).fotos?.[0]).filter(Boolean);
}

// Foto del producto. Si tiene varias: se cambian tocando la foto, deslizando (celular) o con los puntitos.
// conInfo agrega el botón "Info" que abre la ficha.
function crearMedia(item, conInfo = false) {
  const media = document.createElement("div");
  media.className = "media";
  const fotos = fotosDe(item);
  const esCollage = !(item.fotos && item.fotos.length) && fotos.length > 1;
  if (conInfo) media.append(crearBotonInfo(item));
  if (!fotos.length) {
    media.classList.add("sin-foto");
    media.append("Foto próximamente");
    return media;
  }
  if (esCollage) {
    media.classList.add("collage");
    fotos.slice(0, 4).forEach((src) => {
      const img = document.createElement("img");
      img.src = src; img.alt = ""; img.loading = "lazy";
      media.append(img);
    });
    return media;
  }
  const img = document.createElement("img");
  img.src = fotos[0]; img.alt = item.nombre; img.loading = "lazy"; img.width = 600; img.height = 600;
  media.append(img);
  if (fotos.length > 1) {
    media.classList.add("varias");
    const dots = document.createElement("div");
    dots.className = "dots";
    let actual = 0;
    const ir = (i) => {
      actual = (i + fotos.length) % fotos.length;
      img.src = fotos[actual];
      dots.querySelectorAll("button").forEach((d, j) => d.setAttribute("aria-current", j === actual));
    };
    fotos.forEach((_, i) => {
      const d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", `Foto ${i + 1} de ${item.nombre}`);
      d.setAttribute("aria-current", i === 0);
      d.addEventListener("click", (e) => { e.stopPropagation(); ir(i); });
      dots.append(d);
    });
    media.append(dots);
    // Tocar la foto pasa a la siguiente; deslizar a los costados avanza o retrocede
    let x0 = null, y0 = 0, deslizo = false;
    media.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; deslizo = false; });
    media.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) { deslizo = true; ir(actual + (dx < 0 ? 1 : -1)); }
    });
    media.addEventListener("pointercancel", () => { x0 = null; });
    media.addEventListener("click", (e) => {
      if (e.target.closest(".dots, .info-btn")) return;
      if (deslizo) { deslizo = false; return; }
      ir(actual + 1);
    });
  }
  return media;
}

// Botón "Info" sobre la foto: abre la ficha del producto
function crearBotonInfo(item) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "info-btn";
  b.textContent = "Info";
  b.setAttribute("aria-label", `Ver ficha de ${item.nombre}`);
  b.addEventListener("click", (e) => { e.stopPropagation(); abrirFicha(item); });
  return b;
}

// Link que abre la ficha del producto (con dirección propia: #p-nombre-del-producto)
function linkFicha(item) {
  const a = document.createElement("a");
  a.href = `#p-${slug(item.nombre)}`;
  a.className = "link-ficha";
  a.textContent = item.nombre;
  a.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(item); });
  return a;
}

function crearCard(item) {
  const card = document.createElement("article");
  card.className = "card";

  const h3 = document.createElement("h3");
  h3.append(linkFicha(item));
  const p = document.createElement("p");
  p.className = "detalle";
  p.textContent = item.detalle;
  card.append(crearMedia(item, true));
  if (item.etiqueta || item.sinStock) {
    const tag = document.createElement("span");
    tag.className = "mono etiqueta";
    tag.textContent = item.sinStock ? "Sin stock" : item.etiqueta;
    card.append(tag);
  }
  card.append(h3, p);

  // En celular la descripción se corta a 2 renglones; "Más info" la muestra entera
  if (item.detalle && item.detalle.length > 45) {
    const mas = document.createElement("button");
    mas.type = "button";
    mas.className = "leer-mas";
    mas.textContent = "Más info";
    mas.setAttribute("aria-expanded", "false");
    mas.addEventListener("click", () => {
      const abierta = card.classList.toggle("info-abierta");
      mas.setAttribute("aria-expanded", abierta);
      mas.textContent = abierta ? "Menos info" : "Más info";
    });
    card.append(mas);
  }

  if (item.componentes && item.componentes.length) {
    const ul = document.createElement("ul");
    ul.className = "incluye";
    item.componentes.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.cantidad} × ${buscar(c.id).nombre}`;
      ul.append(li);
    });
    card.append(ul);
  }

  card.append(crearPie(item, "card-foot"));
  return card;
}

// Botón redondo "+" que suma una unidad al carrito y muestra un ✓ un instante
function crearBotonMas(item) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "add-btn";
  btn.textContent = "+";
  btn.setAttribute("aria-label", `Agregar ${item.nombre} al carrito`);
  btn.addEventListener("click", () => {
    cambiarCantidad(item.id, 1);
    evento("add_to_cart", { currency: "ARS", value: item.precio || 0, items: [{ item_id: item.id, item_name: item.nombre, price: item.precio || 0, quantity: 1 }] });
    btn.textContent = "✓";
    btn.classList.add("ok");
    setTimeout(() => { btn.textContent = "+"; btn.classList.remove("ok"); }, 1000);
  });
  return btn;
}

// Sin stock: en lugar del "+", un botón que pregunta por WhatsApp cuándo vuelve
function crearBotonConsultar(item) {
  const a = document.createElement("a");
  a.className = "consultar-btn";
  a.href = waLink(`¡Hola! Vi en la web el ${item.nombre}, que figura sin stock. ¿Saben cuándo vuelve a estar disponible?`);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "Consultar disponibilidad";
  a.addEventListener("click", () => evento("consultar_sin_stock", { item_id: item.id }));
  return a;
}

// Fila de abajo de cada tarjeta: precio a la izquierda, "+" a la derecha. Los kits muestran cuánto se ahorra.
function crearPie(item, clase) {
  const pie = document.createElement("div");
  pie.className = clase;
  const pr = document.createElement("div");
  pr.className = "price-box";
  if (item.suelto && !item.sinStock) {
    const antes = document.createElement("s");
    antes.className = "price-antes";
    antes.textContent = formatoPrecio(item.suelto);
    antes.setAttribute("aria-label", `Precio por separado ${formatoPrecio(item.suelto)}`);
    pr.append(antes);
  }
  const precio = document.createElement("p");
  precio.className = "price";
  precio.textContent = item.sinStock ? "" : precioVisible(item);
  pr.append(precio);
  if (item.suelto && !item.sinStock) {
    const ahorro = document.createElement("span");
    ahorro.className = "ahorro";
    ahorro.textContent = `Ahorrás ${formatoPrecio(item.suelto - item.precio)}`;
    pr.append(ahorro);
  }
  pie.append(pr, item.sinStock ? crearBotonConsultar(item) : crearBotonMas(item));
  return pie;
}

function renderProductos() {
  const grid = $("#product-grid");
  grid.replaceChildren();
  const filtrados = PRODUCTS.filter((x) => filtroActual === "todos" || (x.categorias || []).includes(filtroActual));
  const visibles = productosExpandido ? filtrados : filtrados.slice(0, PRODUCTOS_VISIBLES);
  visibles.forEach((x) => grid.append(crearCard(x)));
  const btn = $("#product-ver-mas");
  if (btn) btn.hidden = filtrados.length <= visibles.length;
}

// Aplica un filtro tanto desde los botones de #filters como desde los links de categorías del hero
function aplicarFiltro(clave) {
  if (!USOS[clave]) return;
  filtroActual = clave;
  productosExpandido = false;
  $("#filters").querySelectorAll(".filter").forEach((el) => el.setAttribute("aria-pressed", el.dataset.clave === clave));
  renderProductos();
}

function renderFiltros() {
  const cont = $("#filters");
  Object.entries(USOS).forEach(([clave, texto]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter";
    b.textContent = texto;
    b.dataset.clave = clave;
    b.setAttribute("aria-pressed", clave === filtroActual);
    b.addEventListener("click", () => aplicarFiltro(clave));
    cont.append(b);
  });
}

// Links de categorías del hero ("Teclados", "Webcams", etc.): además de llevar a #productos, aplican el filtro.
function iniciarCatsHero() {
  const ul = $("#hero-cats");
  if (!ul) return;
  Object.entries(USOS).forEach(([clave, texto]) => {
    if (clave === "todos") return;
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = "#productos";
    a.textContent = texto;
    a.addEventListener("click", () => aplicarFiltro(clave));
    li.append(a);
    ul.append(li);
  });
  if (KITS.length) {
    const li = document.createElement("li");
    li.innerHTML = '<a href="#kits">Kits armados</a>';
    ul.append(li);
  }
}

function renderKits() {
  const grid = $("#kit-grid");
  grid.replaceChildren();
  const visibles = kitsExpandido ? KITS : KITS.slice(0, KITS_VISIBLES);
  visibles.forEach((k) => grid.append(crearCard(k)));
  const btn = $("#kit-ver-mas");
  if (btn) btn.hidden = KITS.length <= visibles.length;
}

// ---------- Botones "ver más" ----------
function iniciarVerMas() {
  const btnProductos = $("#product-ver-mas");
  if (btnProductos) {
    btnProductos.addEventListener("click", () => {
      productosExpandido = true;
      renderProductos();
    });
  }
  const btnKits = $("#kit-ver-mas");
  if (btnKits) {
    btnKits.addEventListener("click", () => {
      kitsExpandido = true;
      renderKits();
    });
  }
}

// ---------- Carrito: pantalla ----------
function renderCarrito() {
  const lista = $("#cart-items");
  lista.replaceChildren();

  Object.entries(carrito).forEach(([id, q]) => {
    const item = buscar(id);
    const li = document.createElement("li");
    li.className = "cart-item";

    const info = document.createElement("div");
    const nombre = document.createElement("strong");
    nombre.textContent = item.nombre;
    const sub = document.createElement("small");
    sub.textContent = item.precio == null ? "Precio a confirmar" : formatoPrecio(item.precio * q);
    info.append(nombre, sub);

    const qty = document.createElement("div");
    qty.className = "qty";
    const menos = document.createElement("button");
    menos.type = "button";
    menos.textContent = "−";
    menos.setAttribute("aria-label", `Quitar una unidad de ${item.nombre}`);
    menos.addEventListener("click", () => cambiarCantidad(id, -1));
    const cant = document.createElement("span");
    cant.textContent = q;
    const mas = document.createElement("button");
    mas.type = "button";
    mas.textContent = "+";
    mas.setAttribute("aria-label", `Agregar una unidad de ${item.nombre}`);
    mas.addEventListener("click", () => cambiarCantidad(id, 1));
    qty.append(menos, cant, mas);

    li.append(info, qty);
    lista.append(li);
  });

  const vacio = totalUnidades() === 0;
  $("#cart-empty").hidden = !vacio;
  $("#cart-count").textContent = totalUnidades();
  const total = calcularTotal();
  const z = zonaActual();
  $("#cart-envio").textContent = vacio ? "" : `${z.nombre}: ${textoCosto(z)}`;
  let textoTotal = "";
  if (!vacio) {
    if (total == null) textoTotal = "Total: a confirmar por WhatsApp";
    else if (z.costo == null) textoTotal = `Productos: ${formatoPrecio(total)} + envío`;
    else textoTotal = `Total: ${formatoPrecio(total + z.costo)}`;
  }
  $("#cart-total").textContent = textoTotal;
}

// ---------- Zonas de entrega ----------
function renderZonas() {
  const cuerpo = $("#zonas-body");
  const select = $("#cart-zona");
  ZONAS.forEach((z) => {
    const tr = document.createElement("tr");
    [z.nombre, textoCosto(z)].forEach((t) => {
      const td = document.createElement("td");
      td.textContent = t;
      tr.append(td);
    });
    cuerpo.append(tr);
    const op = document.createElement("option");
    op.value = z.id;
    op.textContent = z.nombre;
    select.append(op);
  });
  select.addEventListener("change", renderCarrito);
}

// ---------- Carrito: abrir, cerrar y enviar ----------
function abrirCarrito() {
  $("#cart").hidden = false;
  $("#overlay").hidden = false;
  document.documentElement.classList.add("sin-scroll"); // el fondo no se mueve mientras el carrito está abierto
  $("#cart-btn").setAttribute("aria-expanded", "true");
  $("#cart-close").focus();
  evento("view_cart");
}

function cerrarCarrito() {
  $("#cart").hidden = true;
  $("#overlay").hidden = true;
  document.documentElement.classList.remove("sin-scroll");
  $("#cart-btn").setAttribute("aria-expanded", "false");
  $("#cart-btn").focus();
}

// Con el carrito abierto, Tab y Shift+Tab dan la vuelta adentro del carrito
function atraparFoco(e) {
  if (e.key !== "Tab" || $("#cart").hidden) return;
  const foco = [...$("#cart").querySelectorAll("button, input, select, textarea, a[href]")].filter((el) => !el.disabled && el.offsetParent);
  if (!foco.length) return;
  const primero = foco[0], ultimo = foco[foco.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}

// Código corto para encontrar el pedido rápido en WhatsApp (ej. DO-4K7P)
function codigoPedido() {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 4; i++) c += letras[Math.floor(Math.random() * letras.length)];
  return `DO-${c}`;
}

function armarMensaje() {
  const nombre = $("#cart-nombre").value.trim();
  const nota = $("#cart-nota").value.trim();
  const lineas = Object.entries(carrito).map(([id, q]) => {
    const item = buscar(id);
    const precio = item.precio == null ? "" : ` (${formatoPrecio(item.precio)} c/u)`;
    return `- ${q} x ${item.nombre}${precio}`;
  });
  const total = calcularTotal();
  return [
    `Hola, soy ${nombre}. Quiero hacer este pedido (${codigoPedido()}):`,
    ...lineas,
    `Entrega: ${zonaActual().nombre} (${zonaActual().costo == null ? "costo a coordinar" : textoCosto(zonaActual()).toLowerCase()}).`,
    `Medio de pago: ${$("#cart-pago").value}.`,
    total == null ? "Total: a confirmar." : `Total de productos: ${formatoPrecio(total)}.`,
    nota ? `Notas: ${nota}` : "",
  ].filter(Boolean).join("\n");
}

function enviarPedido() {
  const error = $("#cart-error");
  if (totalUnidades() === 0) {
    error.textContent = "Agregá al menos un producto.";
    return;
  }
  if (!$("#cart-nombre").value.trim()) {
    error.textContent = "Ingresá tu nombre.";
    $("#cart-nombre").focus();
    return;
  }
  error.textContent = "";
  evento("begin_checkout", { currency: "ARS", value: calcularTotal() || 0, items: Object.entries(carrito).map(([id, q]) => ({ item_id: id, item_name: buscar(id).nombre, quantity: q })) });
  window.open(waLink(armarMensaje()), "_blank", "noopener");
}

function iniciarCarrito() {
  $("#cart-btn").addEventListener("click", abrirCarrito);
  $("#cart-close").addEventListener("click", cerrarCarrito);
  $("#overlay").addEventListener("click", cerrarCarrito);
  $("#cart-send").addEventListener("click", enviarPedido);
  $("#cart-clear").addEventListener("click", () => {
    carrito = {};
    guardarCarrito();
    renderCarrito();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#cart").hidden) cerrarCarrito();
    atraparFoco(e);
  });
  renderCarrito();
}

// ---------- Menú móvil y formulario de contacto ----------
function iniciarMenu() {
  const btn = $("#menu-btn");
  const nav = $("#nav");
  btn.addEventListener("click", () => {
    const abierto = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", abierto);
  });
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    })
  );
}

function iniciarFormulario() {
  const form = $("#contact-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = form.nombre.value.trim();
    const mensaje = form.mensaje.value.trim();
    $("#err-nombre").textContent = nombre ? "" : "Ingresá tu nombre.";
    $("#err-mensaje").textContent = mensaje ? "" : "Contanos qué necesitás.";
    if (!nombre || !mensaje) return;

    const empresa = form.empresa.value.trim();
    const quien = empresa ? `${nombre}, de ${empresa}` : nombre;
    const texto = `Hola, soy ${quien}. Es para: ${form.uso.value}. ${mensaje}`;
    evento("contacto_whatsapp", { origen: "formulario" });
    window.open(waLink(texto), "_blank", "noopener");
  });
}

// ---------- Links fijos de contacto (Contacto y pie): WhatsApp e Instagram ----------
function iniciarLinksContacto() {
  document.querySelectorAll('a[href^="https://wa.me/"]:not(#arrepentimiento):not([data-medido])').forEach((a) => {
    a.dataset.medido = "1";
    a.addEventListener("click", () => evento("contacto_whatsapp", { origen: a.closest("footer") ? "pie" : "seccion_contacto" }));
  });
  document.querySelectorAll('a[href*="instagram.com/duqueorate"]').forEach((a) => {
    a.addEventListener("click", () => evento("click_instagram", { origen: a.closest("footer") ? "pie" : "seccion_contacto" }));
  });
}

// ---------- Botón flotante de WhatsApp ----------
function iniciarWhatsappFloat() {
  const btn = $("#wa-float");
  if (!btn) return;
  btn.addEventListener("click", () => {
    evento("contacto_whatsapp", { origen: "boton_flotante" });
    window.open(waLink(CONFIG.mensajesWhatsapp[modo]), "_blank", "noopener");
  });
}

// ---------- Eslóganes en la pestaña cuando la persona se va a otra ----------
function iniciarTituloPestana() {
  if (!CONFIG.titulosPestana.length) return;
  const original = document.title;
  let reloj = null;
  let i = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      const frases = totalUnidades() > 0 ? ["Tenés productos en el carrito", ...CONFIG.titulosPestana] : CONFIG.titulosPestana;
      // El primer cambio es inmediato; después alterna con el título original cada 2,5 s
      const mostrar = () => {
        document.title = i % 2 === 0 ? frases[(i / 2) % frases.length] : original;
        i++;
      };
      mostrar();
      reloj = setInterval(mostrar, 2500);
    } else {
      clearInterval(reloj);
      document.title = original;
      i = 0;
    }
  });
}

// ---------- Portada bento: productos destacados en los casilleros ----------
function elegirDestacados() {
  const conFoto = PRODUCTS.filter((x) => fotosDe(x).length && !x.sinStock);
  const marcados = conFoto.filter((x) => x.destacado || x.portada).sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0));
  const resto = conFoto.filter((x) => !marcados.includes(x));
  return [...marcados, ...resto].slice(0, BENTO_PRODUCTOS);
}

function renderBento() {
  const elegidos = elegirDestacados();
  document.querySelectorAll(".bento [data-slot]").forEach((tile) => {
    const item = elegidos[Number(tile.dataset.slot)];
    tile.replaceChildren();
    tile.hidden = !item;
    if (!item) return;
    const titulo = document.createElement("h2"); // h2: la portada va justo después del h1
    titulo.className = "tile-title";
    titulo.append(linkFicha(item));
    if (tile.classList.contains("tile-wide")) {
      const info = document.createElement("div");
      info.className = "tile-info";
      const etiqueta = document.createElement("span");
      etiqueta.className = "mono";
      etiqueta.textContent = item.destacado ? "Destacado" : "Recomendado";
      info.append(etiqueta, titulo, crearPie(item, "tile-foot"));
      tile.append(crearMedia(item, true), info);
    } else {
      tile.append(crearMedia(item, true), titulo, crearPie(item, "tile-foot"));
    }
  });

  // Casillero de kits: los 2 primeros, cada uno con su "+"
  const lista = $("#tile-kits-list");
  lista.replaceChildren();
  KITS.slice(0, 2).forEach((k) => {
    const li = document.createElement("li");
    const info = document.createElement("div");
    info.className = "kit-info";
    const nombre = document.createElement("strong");
    nombre.append(linkFicha(k));
    const detalle = document.createElement("small");
    detalle.textContent = (k.componentes || []).map((c) => (buscar(c.id) || {}).nombre).filter(Boolean).join(" + ");
    const pr = document.createElement("span");
    pr.className = "price";
    pr.textContent = precioVisible(k);
    info.append(nombre, detalle, pr);
    if (k.suelto) {
      const ahorro = document.createElement("span");
      ahorro.className = "ahorro";
      ahorro.textContent = `Ahorrás ${formatoPrecio(k.suelto - k.precio)}`;
      info.append(ahorro);
    }
    li.append(info, crearBotonMas(k));
    lista.append(li);
  });
  $("#tile-kits").hidden = !KITS.length;
}

// ---------- Selector "Casa / Estudio" – "Empresas" ----------
function aplicarModo(nuevo, guardar = true) {
  modo = nuevo === "empresas" ? "empresas" : "casa";
  document.body.dataset.modo = modo;
  document.querySelectorAll(".modo-btn").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === modo));
  $("#tile-wa").href = waLink(CONFIG.mensajesWhatsapp[modo]);
  // En el formulario de contacto, deja preseleccionado el uso que corresponde
  const uso = $("#uso");
  if (uso) uso.selectedIndex = modo === "empresas" ? 2 : 0;
  if (guardar) {
    try { localStorage.setItem(CONFIG.claveModo, modo); } catch (err) { /* sin almacenamiento: no pasa nada */ }
  }
  renderBento();
  renderProductos();
  renderKits();
}

function iniciarModo() {
  document.querySelectorAll(".modo-btn").forEach((b) => b.addEventListener("click", () => aplicarModo(b.dataset.modo)));
  let guardado = "casa";
  try { guardado = localStorage.getItem(CONFIG.claveModo) || "casa"; } catch (err) { /* idem */ }
  aplicarModo(guardado, false);
}

// En celular, el selector "Casa / Estudio" – "Empresas" se ve solo arriba de todo y se esconde al bajar.
// Al esconderlo se compensa el scroll para que la página no pegue un salto.
function iniciarModoScroll() {
  const header = $(".site-header");
  const selector = $(".modo");
  const celular = window.matchMedia("(max-width:860px)");
  let escondido = false;
  const revisar = () => {
    if (!celular.matches) {
      if (escondido) { header.classList.remove("modo-oculto"); escondido = false; }
      return;
    }
    const y = window.scrollY;
    if (!escondido && y > 140) {
      const alto = selector.offsetHeight + 10; // 10 = separación entre filas del header
      header.classList.add("modo-oculto");
      escondido = true;
      window.scrollBy({ top: -alto, behavior: "instant" });
    } else if (escondido && y < 10) {
      header.classList.remove("modo-oculto");
      escondido = false;
    }
  };
  window.addEventListener("scroll", revisar, { passive: true });
  celular.addEventListener("change", revisar);
  revisar();
}

// ---------- Cotizador para empresas ----------
function iniciarCotizador() {
  const form = $("#cotizador-form");
  if (!form) return;
  const opciones = form.querySelectorAll(".opcion");
  opciones.forEach((b) => b.addEventListener("click", () => opciones.forEach((o) => o.setAttribute("aria-pressed", o === b))));
  form.querySelectorAll(".chip").forEach((c) =>
    c.addEventListener("click", () => c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true"))
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const puestos = (form.querySelector('.opcion[aria-pressed="true"]') || {}).dataset?.puestos || "varios puestos";
    const necesidades = [...form.querySelectorAll('.chip[aria-pressed="true"]')].map((c) => c.dataset.necesidad);
    const error = $("#cot-error");
    if (!necesidades.length) {
      error.textContent = "Elegí al menos una opción de lo que necesitás.";
      return;
    }
    error.textContent = "";
    const empresa = $("#cot-empresa").value.trim();
    const texto = `Hola${empresa ? `, les escribo de ${empresa}` : ""}. Quiero cotizar ${puestos} con: ${necesidades.join(", ")}.`;
    evento("pedido_cotizacion", { puestos });
    window.open(waLink(texto), "_blank", "noopener");
  });
}

// ---------- Ficha de producto: ventana con fotos, datos, precio, "+" y compartir ----------
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let fichaActual = null;

function abrirFicha(item, cambiarDireccion = true) {
  const dlg = $("#ficha");
  if (!dlg || !item) return;
  fichaActual = item;
  const media = $("#ficha-media");
  media.replaceChildren(crearMedia(item));
  $("#ficha-etiqueta").textContent = item.sinStock ? "Sin stock" : item.etiqueta || "";
  $("#ficha-etiqueta").hidden = !(item.sinStock || item.etiqueta);
  $("#ficha-titulo").textContent = item.nombre;
  $("#ficha-detalle").textContent = item.detalle || "";
  const datos = $("#ficha-datos");
  datos.replaceChildren();
  const filas = (typeof FICHAS !== "undefined" && FICHAS[item.id]) || [];
  filas.forEach(([k, v]) => {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = v;
    datos.append(dt, dd);
  });
  datos.hidden = !filas.length;
  const incluye = $("#ficha-incluye");
  incluye.replaceChildren();
  (item.componentes || []).forEach((c) => {
    const li = document.createElement("li");
    li.textContent = `${c.cantidad} × ${(buscar(c.id) || {}).nombre || ""}`;
    incluye.append(li);
  });
  incluye.hidden = !(item.componentes || []).length;
  $("#ficha-pie").replaceChildren(crearPie(item, "ficha-foot"));
  if (cambiarDireccion) history.replaceState(null, "", `#p-${slug(item.nombre)}`);
  if (!dlg.open) dlg.showModal();
  evento("view_item", { currency: "ARS", value: item.precio || 0, items: [{ item_id: item.id, item_name: item.nombre, price: item.precio || 0 }] });
}

function cerrarFicha() {
  const dlg = $("#ficha");
  if (dlg && dlg.open) dlg.close();
}

async function compartirFicha() {
  const item = fichaActual;
  if (!item) return;
  const url = `https://duqueorate.github.io/p/${slug(item.nombre)}.html`;
  const texto = `${item.nombre}${item.precio != null ? ` a ${formatoPrecio(item.precio)}` : ""} en Duque Orate`;
  evento("share", { method: navigator.share ? "nativo" : "whatsapp", item_id: item.id });
  if (navigator.share) {
    try { await navigator.share({ title: item.nombre, text: texto, url }); return; } catch (err) { if (err && err.name === "AbortError") return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texto}: ${url}`)}`, "_blank", "noopener");
}

function iniciarFichas() {
  const dlg = $("#ficha");
  if (!dlg) return;
  $("#ficha-cerrar").addEventListener("click", cerrarFicha);
  $("#ficha-compartir").addEventListener("click", compartirFicha);
  // Tocar afuera de la ficha la cierra
  dlg.addEventListener("click", (e) => { if (e.target === dlg) cerrarFicha(); });
  dlg.addEventListener("close", () => {
    fichaActual = null;
    if (location.hash.startsWith("#p-")) history.replaceState(null, "", location.pathname + location.search);
  });
  const desdeDireccion = () => {
    const m = location.hash.match(/^#p-(.+)$/);
    if (!m) return;
    const item = [...PRODUCTS, ...KITS].find((x) => slug(x.nombre) === m[1]);
    if (item) abrirFicha(item, false);
  };
  window.addEventListener("hashchange", desdeDireccion);
  desdeDireccion();
}

// ---------- Portada en celular: el texto largo y las categorías se pliegan en "Ver más" ----------
function iniciarHeroPlegable() {
  const hero = $(".tile-hero");
  const btn = $("#hero-mas");
  if (!hero || !btn) return;
  btn.addEventListener("click", () => {
    const abierto = hero.classList.toggle("abierto");
    btn.setAttribute("aria-expanded", abierto);
    btn.textContent = abierto ? "Ver menos" : "Ver más";
  });
}

// ---------- Pie: CUIT, factura y Data Fiscal (se completan en CONFIG) ----------
function iniciarLegal() {
  const cuit = $("#legal-cuit");
  if (cuit) { cuit.hidden = !CONFIG.cuit; cuit.textContent = CONFIG.cuit ? `CUIT ${CONFIG.cuit}` : ""; }
  const fac = $("#legal-factura");
  if (fac) fac.textContent = CONFIG.factura;
  const df = $("#data-fiscal");
  if (df && CONFIG.dataFiscal.link && CONFIG.dataFiscal.imagen) {
    const a = document.createElement("a");
    a.href = CONFIG.dataFiscal.link; a.target = "_F960AFIPInfo"; a.rel = "noopener";
    const img = document.createElement("img");
    img.src = CONFIG.dataFiscal.imagen; img.alt = "Data Fiscal"; img.width = 60; img.height = 82;
    a.append(img); df.append(a); df.hidden = false;
  }
  const arr = $("#arrepentimiento");
  if (arr) {
    arr.href = waLink("Hola, quiero arrepentirme de una compra (botón de arrepentimiento). Mi nombre es: ... Código de pedido o fecha de compra: ...");
    arr.addEventListener("click", () => evento("boton_arrepentimiento"));
  }
}

// ---------- Datos para Google: productos con precio y disponibilidad ----------
function publicarDatosProductos() {
  const base = "https://duqueorate.github.io/";
  const lista = [...PRODUCTS, ...KITS].filter((x) => x.precio != null).map((x, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Product",
      name: x.nombre,
      description: x.detalle,
      image: fotosDe(x)[0] ? base + fotosDe(x)[0] : undefined,
      offers: {
        "@type": "Offer",
        price: x.precio,
        priceCurrency: "ARS",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: "Duque Orate Tech" },
        availability: x.sinStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        url: `${base}p/${slug(x.nombre)}.html`,
      },
    },
  }));
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: lista });
  document.head.append(s);
}

document.addEventListener("DOMContentLoaded", () => {
  iniciarAnalitica();
  carrito = cargarCarrito();
  const promo = $("#promo");
  CONFIG.promo.forEach((frase) => {
    const s = document.createElement("span");
    s.className = "promo-item";
    s.textContent = frase;
    promo.append(s);
  });
  promo.hidden = !CONFIG.promo.length;
  $("#year").textContent = new Date().getFullYear();
  renderFiltros();
  renderZonas();
  iniciarModo(); // dibuja portada, productos y kits según el modo guardado
  iniciarModoScroll();
  iniciarMenu();
  iniciarFormulario();
  iniciarCarrito();
  iniciarWhatsappFloat();
  iniciarTituloPestana();
  iniciarCotizador();
  iniciarCatsHero();
  iniciarVerMas();
  iniciarHeroPlegable();
  $("#tile-wa").addEventListener("click", () => evento("contacto_whatsapp", { origen: "portada" }));
  iniciarLinksContacto();
  iniciarLegal();
  publicarDatosProductos();
  iniciarFichas();
});