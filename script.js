// === CONFIGURACIÓN ===
const TELEFONO = "506XXXXXXXX"; // REEMPLAZAR: solo dígitos, con 506
const MENSAJE = "Hola, Café Bruma. Quiero hacer un pedido:";
const TOTAL = 60;
const ruta = i => `assets/frames/frame-${String(i + 1).padStart(3, "0")}.webp`;

const escena = document.getElementById("escena");
const lienzo = document.getElementById("lienzo");
const ctx = lienzo.getContext("2d");
const reducido = matchMedia("(prefers-reduced-motion: reduce)");

const fotos = [];            // imágenes ya cargadas
let usarDibujo = false;      // true si falta algún fotograma
let actual = 0;
let secuenciaPedida = false;
let pendiente = false;

// === CARGA ===
function cargar(i) {
  return new Promise(resolve => {
    if (fotos[i]) return resolve(true);
    const img = new Image();
    img.onload = () => { fotos[i] = img; resolve(true); };
    img.onerror = () => resolve(false);
    img.src = ruta(i);
  });
}

async function iniciar() {
  actualizar();
  // Con movimiento reducido solo se pide la imagen fija (taza llena)
  const primero = reducido.matches ? TOTAL - 1 : 0;
  if (!(await cargar(primero))) usarDibujo = true;
  pintar();
  if (usarDibujo || reducido.matches || secuenciaPedida) return;

  secuenciaPedida = true;
  for (let i = 1; i < TOTAL && !usarDibujo; i += 6) {
    const lote = [];
    for (let j = i; j < Math.min(i + 6, TOTAL); j++) lote.push(cargar(j));
    if ((await Promise.all(lote)).includes(false)) usarDibujo = true;
    pintar();
  }
}

// === SCROLL ===
function actualizar() {
  pendiente = false;
  let p = 1;
  if (!reducido.matches) {
    const recorrido = escena.offsetHeight - escena.firstElementChild.offsetHeight;
    p = Math.min(1, Math.max(0, -escena.getBoundingClientRect().top / recorrido));
  }
  actual = Math.round(p * (TOTAL - 1));
  escena.classList.toggle("llena", p >= 0.9);
  escena.classList.toggle("empezada", p > 0.03);
  pintar();
}

addEventListener("scroll", () => {
  if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); }
}, { passive: true });

// === CANVAS ===
function pintar() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (lienzo.width !== Math.round(w * dpr) || lienzo.height !== Math.round(h * dpr)) {
    lienzo.width = Math.round(w * dpr);
    lienzo.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (!usarDibujo) {
    // Muestra el fotograma pedido o el anterior más cercano ya cargado
    let i = actual;
    while (i >= 0 && !fotos[i]) i--;
    const img = fotos[i] || (reducido.matches && fotos[TOTAL - 1]);
    if (img) {
      const e = Math.min(w / img.width, h / img.height);
      ctx.drawImage(img, (w - img.width * e) / 2, (h - img.height * e) / 2, img.width * e, img.height * e);
      return;
    }
  }

  // Taza ilustrada en un espacio de 1000 x 1000
  const e = Math.min(w, h) / 1000;
  ctx.translate((w - 1000 * e) / 2, (h - 1000 * e) / 2);
  ctx.scale(e, e);
  dibujarTaza(actual / (TOTAL - 1));
}

const tramo = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

function ovalo(x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function dibujarTaza(p) {
  const lleno = tramo(p, 0.12, 0.75);
  const crema = tramo(p, 0.5, 0.88);
  const vapor = tramo(p, 0.76, 1);
  const nivel = 650 - 125 * lleno; // altura de la superficie

  ctx.save();
  // Ventana en forma de arco
  ctx.beginPath();
  ctx.moveTo(60, 1000);
  ctx.lineTo(60, 440);
  ctx.arc(500, 440, 440, Math.PI, 0);
  ctx.lineTo(940, 1000);
  ctx.clip();

  ctx.fillStyle = "#dfc4a1";
  ctx.fillRect(0, 0, 1000, 1000);

  // Mesa de madera
  ctx.fillStyle = "#7b4a2b";
  ctx.fillRect(0, 710, 1000, 290);
  ctx.strokeStyle = "#5e351d";
  ctx.lineWidth = 4;
  for (let y = 765; y < 1000; y += 75) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(300, y - 14, 650, y + 18, 1000, y - 5);
    ctx.stroke();
  }

  // Plato y asa
  ovalo(500, 800, 330, 80, "rgba(40,20,10,.3)");
  ovalo(500, 778, 320, 78, "#eee0ca");
  ovalo(500, 770, 230, 48, "#d9c6aa");
  ctx.strokeStyle = "#f3e8d6";
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.ellipse(715, 615, 75, 70, 0, -1.8, 1.8);
  ctx.stroke();

  // Cuerpo de cerámica
  ctx.fillStyle = "#f8f0e2";
  ctx.beginPath();
  ctx.moveTo(280, 520);
  ctx.bezierCurveTo(290, 700, 350, 785, 500, 785);
  ctx.bezierCurveTo(650, 785, 710, 700, 720, 520);
  ctx.fill();

  // Borde e interior
  ovalo(500, 520, 220, 80, "#fffaf0");
  ovalo(500, 520, 200, 68, "#d8c4a6");

  // Café dentro de la taza
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(500, 520, 200, 68, 0, 0, Math.PI * 2);
  ctx.clip();
  if (lleno > 0) {
    const rx = 125 + 70 * lleno, ry = 40 + 22 * lleno;
    ovalo(500, nivel, rx, ry, "#3a1c0d");
    ctx.globalAlpha = crema;
    ovalo(500, nivel, rx * 0.95, ry * 0.9, "#b87535");
    ovalo(500, nivel, rx * 0.55, ry * 0.5, "#ca8c48");
    ovalo(470, nivel - 8, rx * 0.18, ry * 0.16, "#e0ad6c");
  }
  ctx.restore();

  // Chorro de espresso (dos hilos)
  const cae = tramo(p, 0.07, 0.13);
  const corta = tramo(p, 0.72, 0.78);
  if (cae > 0 && corta < 1) {
    const arriba = 205 + (nivel - 205) * corta;
    const abajo = 205 + (nivel - 205) * cae;
    ctx.strokeStyle = "#4a2310";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    for (const x of [475, 525]) {
      ctx.beginPath();
      ctx.moveTo(x, arriba);
      ctx.lineTo(x + (500 - x) * 0.4, abajo);
      ctx.stroke();
    }
  }

  // Portafiltro
  ctx.fillStyle = "#2e1b12";
  ctx.fillRect(400, 90, 200, 75);
  ctx.fillRect(595, 108, 260, 34);
  ctx.fillRect(462, 165, 26, 40);
  ctx.fillRect(512, 165, 26, 40);

  // Vapor: depende solo del scroll, así se detiene con él
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.globalAlpha = vapor * 0.75;
  [420, 500, 580].forEach((x, i) => {
    const y = 485 - i % 2 * 30, alto = 190 * vapor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 55, y - alto * 0.35, x + 55, y - alto * 0.65, x, y - alto);
    ctx.stroke();
  });
  ctx.restore();
}

// === WHATSAPP ===
const boton = document.getElementById("whatsapp");
if (/^\d{11}$/.test(TELEFONO)) {
  boton.href = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(MENSAJE)}`;
  boton.target = "_blank";
  boton.rel = "noopener";
  document.getElementById("telefono").textContent = `+506 ${TELEFONO.slice(3, 7)}-${TELEFONO.slice(7)}`;
} else {
  boton.addEventListener("click", ev => {
    ev.preventDefault();
    document.getElementById("aviso").textContent = "Falta configurar el número de WhatsApp en script.js (TELEFONO).";
  });
}

new ResizeObserver(actualizar).observe(lienzo);
reducido.addEventListener("change", iniciar);
iniciar();
