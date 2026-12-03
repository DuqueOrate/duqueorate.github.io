# Precios automáticos desde Elit

Todos los días a las 8:00 (hora argentina) una tarea de GitHub consulta a Elit los productos de `data/elit-productos.json`, calcula el precio de venta y actualiza `js/precios.js`. La web usa ese precio en lugar del de la planilla. Si Elit no tiene stock, el producto se oculta (y los kits que lo usan).

## Cómo se calcula
1. **Costo:** precio de Elit en pesos con IVA, impuestos internos y el dólar del día (como monotributista el IVA no se recupera).
2. **Precio:** costo × (1 + markup del producto). Si el producto no tiene markup propio, usa `markup_default`.
3. **Colchón dólar (opcional):** % extra solo para productos que Elit lista en dólares.
4. **Redondeo:** hasta $100.000 termina en 490/990 (ej. 23.990); arriba de eso, al múltiplo de $5.000.
5. **Nunca a pérdida:** si con el techo de `data/precios-maximos.json` el precio queda igual o por debajo del costo (por ejemplo, terminó una oferta de Elit), el producto se oculta y la tarea abre un aviso (issue) en GitHub. Vuelve a mostrarse solo cuando el costo baje o se suba el techo.
6. **Freno de seguridad:** si un precio se mueve más de 35% de un día al otro, no se publica y queda un aviso en la tarea. Si está bien, se corre a mano con "forzar".

## Kits
El precio de cada kit es la suma de los precios de venta de sus componentes menos el descuento de `data/kits.json` (8%), redondeado hacia abajo. Si algún componente no tiene stock, el kit se oculta. Si con el descuento queda a pérdida, también se oculta y se abre un aviso. El descuento se puede pisar con `descuento_kits` en `PRECIOS_CONFIG`.

## Sin stock
Un producto sin stock en Elit queda como "Consultar disponibilidad" hasta 10 días, y como mucho 3 a la vez (los más recientes). El resto se oculta. Los límites están en `CONFIG` de `js/script.js` (`sinStockMax` y `sinStockDias`).

## Secretos (Settings → Secrets and variables → Actions)
| Secreto | Qué va |
|---|---|
| `ELIT_USER_ID` | Tu user_id de Elit (Mi cuenta → Integración API) |
| `ELIT_TOKEN` | Tu token de Elit |
| `PRECIOS_CONFIG` | Márgenes y redondeo, en JSON (ejemplo abajo) |

```json
{
  "markup_default": 0.30,
  "markup": { "DO-XXX-001": 0.40, "DO-XXX-002": 0.25 },
  "colchon_dolar": 0
}
```

Los márgenes van como secreto, no en el repo: el repo es público.

## Sumar un producto de Elit
Agregá en `data/elit-productos.json` el ID de la planilla y el número del link de Elit (`elit.com.ar/producto/17080-...` → `17080`). Los productos de Supersistemas siguen con el precio de la planilla.

## Correrla a mano
GitHub → Actions → Precios Elit → Run workflow.
