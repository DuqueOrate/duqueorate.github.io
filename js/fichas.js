// Datos de cada producto para su ficha (ventana con detalle, link propio y botón compartir).
// Garantía, peso y medidas salen de Elit; el resto, de la hoja de datos de cada marca.
// Si un producto no está acá, la ficha muestra solo su descripción.
const FICHAS = {
  "DO-COM-001": [["Conexión", "Inalámbrica, con un solo receptor USB para teclado y mouse"], ["Teclado", "En español, con teclas multimedia y resistente a salpicaduras"], ["Pilas", "Incluidas"], ["Garantía", "Oficial de Logitech"]],
  "DO-PAR-001": [["Conexión", "Bluetooth"], ["Carga", "Por USB-C"], ["Resistencia", "Al agua y al polvo"], ["Colores", "Negro, rojo y azul"], ["Garantía", "Oficial de JBL"]],
  "DO-IMP-001": [["Tipo", "Láser monocromática (blanco y negro)"], ["Velocidad", "Hasta 20 páginas por minuto"], ["Conexión", "USB"], ["Tóner", "Brother TN-1060"], ["Garantía", "Oficial de Brother"]],
  "DO-MOU-002": [["Conexión", "Bluetooth, sin receptor"], ["Clics", "Silenciosos"], ["Pila", "1 AA, incluida"], ["Funciona con", "Notebook, PC, tablet y Mac"], ["Medidas", "12 × 9 × 4,4 cm, 122 g"], ["Garantía", "12 meses"]],
  "DO-COM-002": [["Conexión", "Con cable USB"], ["Teclado", "En español con Ñ, resistente a salpicaduras"], ["Mouse", "Óptico, para diestros y zurdos"], ["Garantía", "Oficial de Logitech"]],
  "DO-PAR-002": [["Alimentación", "Por USB"], ["Audio", "Conector de 3,5 mm"], ["Control", "Volumen en el parlante"], ["Medidas", "17 × 11 × 16,5 cm"], ["Garantía", "12 meses"]],
  "DO-WEB-002": [["Resolución", "2K (2592 × 1944) a 30 cuadros por segundo"], ["Micrófono", "Incorporado"], ["Incluye", "Trípode y tapa de privacidad"], ["Conexión", "USB, sin instalar nada"], ["Garantía", "12 meses"]],
  "DO-CAB-001": [["Largo", "3 metros"], ["Resolución", "Full HD"], ["Conectores", "HDMI en las dos puntas"]],
  "DO-IMP-002": [["Tipo", "Láser monocromática (blanco y negro)"], ["Conexión", "Wi-Fi y USB"], ["Desde el celular", "Con la app HP Smart"], ["Tóner", "HP 150A"], ["Garantía", "Oficial de HP"]],
  "DO-PEN-002": [["Capacidad", "64 GB"], ["Conexión", "USB-A 3.2"], ["Diseño", "Giratorio, protege el conector"], ["Garantía", "Oficial de SanDisk"]],
  "DO-PEN-003": [["Capacidad", "32 GB"], ["Conexión", "USB-A 3.2"], ["Diseño", "Giratorio, protege el conector"], ["Garantía", "Oficial de SanDisk"]],
  "DO-PAD-001": [["Medidas", "70 × 30 cm"], ["Base", "Antideslizante"], ["Superficie", "Impermeable"]],
  "DO-MOU-003": [["Conexión", "Inalámbrica, con receptor USB"], ["Pila", "1 AA, incluida"], ["Uso", "Para diestros y zurdos"], ["Color", "Rojo"], ["Garantía", "Oficial de Logitech"]],
  "DO-AUR-001": [["Conexión", "USB-A"], ["Micrófono", "Con reducción de ruido, se puede girar"], ["Controles", "Volumen y silencio en el cable"], ["Peso", "335 g con caja"], ["Garantía", "12 meses"]],
  "DO-AUR-002": [["Conexión", "Ficha de 3,5 mm (audio y micrófono)"], ["Micrófono", "Ajustable"], ["Funciona con", "Notebook, PC, tablet y celular"], ["Garantía", "12 meses"]],
  "DO-AUR-003": [["Marca", "JBL"], ["Peso", "143 g"], ["Color", "Negro"], ["Garantía", "12 meses"]],
  "DO-PAR-003": [["Alimentación", "Por USB"], ["Audio", "Conector de 3,5 mm"], ["Control", "Volumen en el parlante"], ["Garantía", "12 meses"]],
  "DO-MOU-004": [["Conexión", "Con cable USB"], ["Sensor", "Hasta 8.000 DPI"], ["Botones", "6, programables"], ["Luces", "RGB Lightsync"], ["Garantía", "Oficial de Logitech"]],
  "DO-PEN-004": [["Capacidad", "64 GB"], ["Conexión", "USB-C 3.2"], ["Funciona con", "Celulares, tablets y notebooks con USB-C"], ["Garantía", "5 años"]],
  "DO-COM-003": [["Conexión", "Inalámbrica, con un solo receptor USB"], ["Teclado", "Tamaño completo, con teclado numérico"], ["Mouse", "Logitech M310"], ["Pilas", "Incluidas"], ["Garantía", "12 meses"]],
  "DO-MON-001": [["Pantalla", "21,5\" VA Full HD (1920 × 1080)"], ["Frecuencia", "100 Hz, 4 ms"], ["Entradas", "HDMI y VGA"], ["Enchufe", "Americano (necesita adaptador)"], ["Garantía", "12 meses"]],
  "DO-MON-002": [["Pantalla", "23,8\" IPS Full HD (1920 × 1080)"], ["Frecuencia", "100 Hz, 4 ms"], ["Bordes", "Finos"], ["Enchufe", "Americano (necesita adaptador)"], ["Garantía", "Oficial de AOC"]],
  "DO-MON-003": [["Pantalla", "27\" VA Full HD (1920 × 1080)"], ["Frecuencia", "144 Hz, 1 ms"], ["Sincronización", "AMD FreeSync"], ["Enchufe", "Americano (necesita adaptador)"], ["Garantía", "Oficial de AOC"]],
};
