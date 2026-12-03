// ===== minijuego.js =====  CANGREBURGUER: juego de armar hamburguesas (estilo Burger Time)
// ---------- CONFIGURACIÓN (todo lo que puedes tocar está aquí arriba) ----------
const EXT_IMAGENES = "jpg";                 // si usas PNG con transparencia, cambia a "png"
const CARPETA_IMG = "assets/juego/";        // carpeta de las imágenes
const IMAGENES = ["bob"];                   // los enemigos se cargan aparte (ver IMAGENES_ENEMIGOS)
// Otras imágenes con nombre de archivo propio dentro de CARPETA_IMG
const IMAGENES_PNG = { perdiste: "cofre_de_cacahuetes_perdio.png",   // pantalla al perder el minijuego
  gano_cofre: "cofre_de_cacahuates_gano.png",                          // pantalla al ganar los niveles 1 y 2 (cofre de cacahuates)
  crustaceo: "fondo_crustaceo_cascarudo.jpeg" };                       // fondo del juego y de la pantalla final
// Animación de Bob Esponja (PNG sin fondo en nueva_imagen/): 4 cuadros por estado
const CARPETA_BOB = CARPETA_IMG + "nueva_imagen/";
const ANIM_BOB = { quieto: "bod_esponja_quieto_", saltando: "bod_esponja_saltando_", espalda: "bod_esponja_espalda_" };   // espalda: en la escalera
const CUADROS_BOB = 4, VEL_ANIM_BOB = 6;   // cambia de cuadro cada 6 fotogramas (unas 10 veces por segundo)
// Ingredientes con imagen PNG propia (fondo transparente) dentro de CARPETA_IMG
const IMAGENES_ING = { pan_sup: "pan_de_algas_1.png", pan_inf: "pan_de_algas_2.png", carne: "carne.png", lechuga: "lechuga.png",
  queso: "queso.png", cebolla: "cebolla.png", tomate: "tomate.png", pepinillos: "pepinillos.png",
  ketchup: "salsa_roja.png", mostaza: "salsa_amarilla.png", espatula: "espatula.png", tocineta: "tocineta.png" };
// Tamaño de los ingredientes con imagen, relativo a su recuadro (ancho × alto máximos). Súbelo para verlos más grandes.
const ESCALA_ING = { ancho: 1.25, alto: 2.8 };
// Tamaño de los ingredientes ya colocados en "TU HAMBURGUESA": caben en su renglón para no tapar los demás.
const ESCALA_PUESTA = { ancho: 1, alto: 1.3 };
//sonido

// Enemigos: PNG sin fondo de cada uno. Si existe "<nombre>_espalda.png" en la misma carpeta, se usa al bajar o subir
// la escalera; si no, se dibuja su silueta de espaldas (del color de COLOR_PJ, sin la cara).
const CARPETA_ENEMIGOS = "assets/personajes/";
const IMAGENES_ENEMIGOS = { plankton: "plankton", karen: "karen", robot: "robot_secuaz_1" };
// Hacia dónde mira cada imagen original: 1 = derecha, -1 = izquierda. Si un enemigo camina "de reversa", cambia el signo.
const MIRA_A = { plankton: 1, karen: 1, robot: -1 };
// Color de la espalda de cada enemigo (oscuro y sólido para que no parezca transparente)
const COLOR_ESPALDA = { plankton: "#1f7a3a", karen: "#3a4250", robot: "#4a3b33" };
const PASO = { rebote: 4, inclinacion: 0.09, largo: 0.22 };   // caminar: altura del saltito (px), balanceo (rad), rapidez del paso

// Tamaño (px) de cada personaje dentro del juego. Si se ve estirado, cambia w y h.
const TAMANO = { bob: { w: 46, h: 58 }, plankton: { w: 56, h: 72 }, karen: { w: 48, h: 48 }, robot: { w: 52, h: 54 } };
const COLOR_PJ = { bob: "#f7e03c", plankton: "#2e9e4f", karen: "#4a90c2", robot: "#8a949e" };   // color si no hay imagen
const ING_COLOR = { pan: "#e9a23b", carne: "#7a2e1d", lechuga: "#4caf50", queso: "#ffd23f", cebolla: "#e8d5f0", tomate: "#e53935",
  ketchup: "#c62828", mostaza: "#e6b800", pepinillos: "#6a9a2a", tocineta: "#c0533a", espatula: "#9aa5b1" };
const ING_NOMBRE = { pan_inf: "Pan de algas", carne: "Carne de res", lechuga: "Lechuga de mar", queso: "Queso de mar",
  cebolla: "Cebolla de mar", tomate: "Tomate de mar", ketchup: "Kétchup de mar", mostaza: "Mostaza de mar",
  pepinillos: "Pepinillos encurtidos de mar", pan_sup: "Pan de algas", tocineta: "Tocineta crujiente", espatula: "Espátula para voltear" };
const MJ = { W: 960, H: 600, PIEZA_W: 96, PIEZA_H: 22, PISOS: [150, 290, 430], BANDA: 500, LIMITE_X: 715,
  ESCALERAS: [60, 390, 700], PANEL_X: 745, PANEL_W: 200, VEL_JUGADOR: 3, DISPAROS: 3, VIDAS: 3, SALTO: 7.5, GRAVEDAD: 0.55 };   // SALTO = fuerza del salto

// UNA sola Cangreburguer por nivel. FILAS = ingredientes de cada piso (el primero es el piso de arriba).
// Las salsas (kétchup y mostaza) van juntas en el mismo piso, una al lado de la otra.
const FILAS = [["pepinillos", "pan_sup", "tocineta", "espatula"], ["cebolla", "tomate", "ketchup", "mostaza"], ["pan_inf", "carne", "lechuga", "queso"]];
const COLS_X = [165, 295, 495, 625];   // posición horizontal de los 4 ingredientes de cada piso
// RECETA = orden en que se arma la hamburguesa en la zona de ensamblaje (de ABAJO hacia ARRIBA)
const RECETA = ["pan_inf", "carne", "tocineta", "lechuga", "queso", "cebolla", "tomate", "ketchup", "mostaza", "pepinillos", "pan_sup", "espatula"];

const ING_CORTO = { pan_inf: "Pan inf.", carne: "Carne", lechuga: "Lechuga", queso: "Queso", cebolla: "Cebolla", tomate: "Tomate",
  ketchup: "Kétchup", mostaza: "Mostaza", pepinillos: "Pepinillos", pan_sup: "Pan sup.", tocineta: "Tocineta", espatula: "Espátula" };
const NIVELES = [
  { enemigos: ["plankton", "karen"], velEnemigo: 1.3 },
  { enemigos: ["plankton", "karen", "robot"], velEnemigo: 1.6 },
  { enemigos: ["plankton", "robot", "robot", "karen"], velEnemigo: 1.9, panColor: "#8e5bd6", panHue: "hue-rotate(200deg)" },   // último nivel: panes de otro color
];

// ---------- IMÁGENES (si falta una, se dibuja una figura de color) ----------
const IMG = {};
IMAGENES.forEach(n => { const i = new Image(); i.onload = () => { IMG[n] = i; }; i.src = CARPETA_IMG + n + "." + EXT_IMAGENES; });
Object.entries(IMAGENES_PNG).forEach(([n, archivo]) => { const i = new Image(); i.onload = () => { IMG[n] = i; }; i.src = CARPETA_IMG + archivo; });
Object.values(ANIM_BOB).forEach(pre => { for (let k = 1; k <= CUADROS_BOB; k++) {
  const n = pre + k, i = new Image(); i.onload = () => { IMG[n] = i; }; i.src = CARPETA_BOB + n + ".png"; } });
const IMG_ENE = {};                          // enemigo -> { frente, espalda } ya recortados sin el borde transparente
Object.entries(IMAGENES_ENEMIGOS).forEach(([tipo, archivo]) => {
  const i = new Image();
  i.onload = () => {
    const r = recorteVisible(i);
    IMG_ENE[tipo] = Object.assign(IMG_ENE[tipo] || {}, { frente: { img: i, ...r } });
    if (!IMG_ENE[tipo].espalda) IMG_ENE[tipo].espalda = siluetaEspalda(i, r, COLOR_ESPALDA[tipo] || COLOR_PJ[tipo]);
  };
  i.src = CARPETA_ENEMIGOS + archivo + ".png";
  const e = new Image();                     // imagen de espalda opcional: reemplaza a la silueta
  e.onload = () => { IMG_ENE[tipo] = Object.assign(IMG_ENE[tipo] || {}, { espalda: { img: e, ...recorteVisible(e) } }); };
  e.src = CARPETA_ENEMIGOS + archivo + "_espalda.png";
});
function siluetaEspalda(img, r, color) {     // el personaje visto de espaldas: sólido, de su color, sin cara y con contorno
  const B = Math.max(3, Math.round(r.w / 40)), W = r.w + 2 * B, H = r.h + 2 * B;   // B = grosor del contorno
  // 1) el cuerpo: la imagen original casi tapada por su color (se nota la forma y algo de textura, no la cara)
  const cu = document.createElement("canvas"); cu.width = W; cu.height = H;
  const k = cu.getContext("2d");
  for (let i = 0; i < 3; i++) k.drawImage(img, r.x, r.y, r.w, r.h, B, B, r.w, r.h);   // varias veces: bordes sin transparencia
  k.globalCompositeOperation = "source-atop";
  k.fillStyle = color; k.fillRect(0, 0, W, H);                                         // relleno sólido del color de la espalda
  k.globalAlpha = 0.35; k.globalCompositeOperation = "multiply";
  k.drawImage(img, r.x, r.y, r.w, r.h, B, B, r.w, r.h);                                // algo de la textura original (más oscura)
  k.globalAlpha = 1; k.globalCompositeOperation = "source-atop";
  const g = k.createLinearGradient(0, 0, W, 0);                                        // volumen: más oscuro a los lados
  g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(0.45, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.4)");
  k.fillStyle = g; k.fillRect(0, 0, W, H);
  // 2) el contorno oscuro (la forma desplazada alrededor) y el cuerpo encima
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const cx = cv.getContext("2d");
  for (let a = 0; a < 16; a++) cx.drawImage(cu, Math.cos(a * Math.PI / 8) * B, Math.sin(a * Math.PI / 8) * B);
  cx.globalCompositeOperation = "source-in"; cx.fillStyle = "#1b1530"; cx.fillRect(0, 0, W, H);
  cx.globalCompositeOperation = "source-over"; cx.drawImage(cu, 0, 0);
  return { img: cv, x: 0, y: 0, w: W, h: H };
}
const IMG_ING = {};                          // ingrediente -> { img, x, y, w, h } (recorte sin el borde transparente)
Object.entries(IMAGENES_ING).forEach(([ing, archivo]) => {
  const i = new Image();
  i.onload = () => { IMG_ING[ing] = { img: i, ...recorteVisible(i) }; };
  i.src = CARPETA_IMG + archivo;
});
function recorteVisible(img) {               // caja de los píxeles visibles; si el navegador no deja leerlos, la imagen completa
  try {
    const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, img.width, img.height).data;
    let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++)
      if (d[(y * img.width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  } catch (e) { /* file:// bloquea getImageData: se usa la imagen completa */ }
  return { x: 0, y: 0, w: img.width, h: img.height };
}
const imgDe = ing => ing.startsWith("pan") ? "pan" : ing;
function cubrir(c, img, x, y, w, h) {       // ajusta cualquier imagen al recuadro sin deformarla
  const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function contener(c, img, x, y, w, h) {    // la imagen completa dentro del recuadro, centrada y sin deformar
  const r = Math.min(w / img.width, h / img.height), dw = img.width * r, dh = img.height * r;
  c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function redondo(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }

// ---------- ESTADO ----------
const J = { activo: false, nivel: 0, puntos: 0, vidas: 3, arma: "burbuja", disparos: 3, P: null, enemigos: [], balas: [], cols: [],
  L: 0, pisos: [], msg: null, teclas: {}, inv: 0, ctx: null, ult: 0, acu: 0, velo: null,
  animFrame: 0, animTimer: 0 };   // cuadro actual de la animación de Bob
const TECLAS_JUEGO = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD", "KeyZ", "KeyX", "Enter"];
const minijuegoActivo = () => J.activo;

function indicePiso(y) { return J.pisos.findIndex(p => Math.abs(p - y) < 0.5); }
function avanzarY(y, d) {                    // mueve en vertical y se detiene al pasar por un piso
  let ny = Math.max(J.pisos[0], Math.min(J.pisos[J.L], y + d));
  for (let i = 0; i <= J.L; i++) if (Math.abs(y - J.pisos[i]) > 0.01 && (y - J.pisos[i]) * (ny - J.pisos[i]) <= 0) { ny = J.pisos[i]; break; }
  return ny;
}

// ---------- NIVELES ----------
const hueco = i => ({ x: MJ.PANEL_X + MJ.PANEL_W / 2, y: 540 - i * 20 });   // base del hueco i en la zona de ensamblaje
function cargarNivel(n) {
  J.nivel = n; J.pisos = MJ.PISOS.slice(); J.L = J.pisos.length - 1; J.puestas = 0;
  J.piezas = FILAS.flatMap((fila, r) => fila.map((ing, k) => ({ ing, fila: r, x: COLS_X[k], y: J.pisos[r], estado: "fila", slot: RECETA.indexOf(ing) })));
  J.disparos = MJ.DISPAROS; J.balas = []; reiniciarPosiciones(120);
}

function reiniciarPosiciones(invulnerable) {
  J.P = { x: MJ.W / 2, y: J.pisos[0], dir: -1, h: 0, vh: 0, alto: 0, escalera: false, trepa: 0 };
  J.enemigos = NIVELES[J.nivel].enemigos.map((t, i) => ({ tipo: t, x: i % 2 ? MJ.ESCALERAS[2] : MJ.ESCALERAS[0], y: J.pisos[0], vivo: true, rev: 0, sube: 0, dir: 1, espera: 90 + i * 100, paso: 0, escalera: false }));
}
function nuevoJuego() {
  J.vidas = MJ.VIDAS; J.puntos = 0; J.arma = "burbuja"; J.msg = null; cargarNivel(0);
  sonar("cancion_juego");
}

// ---------- ACTUALIZAR ----------
function actualizar() {
  if (J.msg) return;
  if (J.inv > 0) J.inv--;
  if (++J.animTimer >= VEL_ANIM_BOB) { J.animTimer = 0; J.animFrame = (J.animFrame + 1) % CUADROS_BOB; }
  moverJugador(); moverPiezas(); moverEnemigos(); moverBalas(); colisiones(); revisarNivel();
}
function moverPiezas() {                      // el ingrediente cae, recorre la banda y se coloca en la hamburguesa
  J.piezas.forEach(p => {
    if (p.estado === "cae") { p.y += 8; if (p.y >= MJ.BANDA) { p.y = MJ.BANDA; p.estado = "vuela"; } }
    else if (p.estado === "vuela") {
      const h = hueco(p.slot), dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy);
      if (d <= 12) {
        p.x = h.x; p.y = h.y; p.estado = "puesta"; J.puestas++; J.puntos += 100;
        if (J.puestas === RECETA.length) { J.puntos += 500; sonar("cangreburguer"); }
      } else { p.x += dx / d * 12; p.y += dy / d * 12; }
    }
  });
}


function pisoCercano(y) {                     // piso más cercano (con tolerancia de 9 px) o -1
  for (let i = 0; i <= J.L; i++) if (Math.abs(J.pisos[i] - y) <= 9) return i;
  return -1;
}
function moverJugador() {
  const P = J.P, T = J.teclas, v = MJ.VEL_JUGADOR;
  const dx = ((T.ArrowRight || T.KeyD) ? 1 : 0) - ((T.ArrowLeft || T.KeyA) ? 1 : 0);
  const dy = ((T.ArrowDown || T.KeyS) ? 1 : 0) - ((T.ArrowUp || T.KeyW) ? 1 : 0);
  if (dx) P.dir = dx;
  if (P.h > 0 || P.vh > 0) {                  // en el aire: se puede mover de lado
    P.x = Math.max(30, Math.min(MJ.LIMITE_X, P.x + dx * v));
    P.h += P.vh; P.vh -= MJ.GRAVEDAD;
    if (P.h <= 0) { P.h = 0; P.vh = 0; aterrizar(); }
    return;
  }
  if (!dy) P.alto = 0;
  const f = pisoCercano(P.y), esc = MJ.ESCALERAS.find(x => Math.abs(P.x - x) <= 16);
  if (dy && dy !== P.alto && esc !== undefined && (f < 0 || (dy < 0 && f > 0) || (dy > 0 && f < J.L))) {
    P.x = esc; P.y = avanzarY(P.y, dy * v); P.trepa += v;
    if (indicePiso(P.y) >= 0) P.alto = dy;    // se detiene en cada piso (suelta y vuelve a presionar para seguir)
  } else if (dx && f >= 0) { P.y = J.pisos[f]; P.x = Math.max(30, Math.min(MJ.LIMITE_X, P.x + dx * v)); }
  P.escalera = indicePiso(P.y) < 0;          // entre dos pisos = en la escalera, se ve de espaldas
}
function saltar() {
  const P = J.P, f = pisoCercano(P.y);
  if (J.msg || P.h > 0 || P.vh > 0 || f < 0) return;
  P.y = J.pisos[f]; P.vh = MJ.SALTO;
}
function aterrizar() {                        // al caer sobre un ingrediente, lo hace caer a la hamburguesa
  const f = pisoCercano(J.P.y); if (f < 0) return;
  J.piezas.forEach(p => { if (p.estado === "fila" && p.fila === f && Math.abs(J.P.x - p.x) < MJ.PIEZA_W / 2) p.estado = "cae"; });
}



function moverEnemigos() {
  const v = NIVELES[J.nivel].velEnemigo;
  J.enemigos.forEach(e => {
    if (!e.vivo) { if (--e.rev <= 0) { e.vivo = true; e.x = e.x < 380 ? 60 : 700; e.y = J.pisos[0]; e.sube = 0; e.espera = 60; e.paso = 0; e.escalera = false; } return; }
    if (e.espera > 0) { e.espera--; return; }
    const x0 = e.x, y0 = e.y, f = indicePiso(e.y);
    if (f < 0) e.y = avanzarY(e.y, e.sube * v);
    else {
      const obj = Math.min(J.L, Math.max(0, Math.round((J.P.y - J.pisos[0]) / (J.pisos[1] - J.pisos[0]))));
      if (f === obj) { const d = J.P.x - e.x; if (Math.abs(d) > v) { e.dir = Math.sign(d); e.x += e.dir * v; } }
      else {
        const lx = MJ.ESCALERAS.reduce((a, b) => Math.abs(b - e.x) < Math.abs(a - e.x) ? b : a);
        if (Math.abs(lx - e.x) > v) { e.dir = Math.sign(lx - e.x); e.x += e.dir * v; }
        else { e.x = lx; e.sube = obj < f ? -1 : 1; e.y = avanzarY(e.y, e.sube * v); }
      }
    }
    // Animación: avanza el paso solo si se movió; de espaldas mientras va por la escalera
    const movio = Math.abs(e.x - x0) + Math.abs(e.y - y0);
    e.paso = movio > 0 ? e.paso + movio : 0;
    e.escalera = indicePiso(e.y) < 0 || (e.y !== y0);
  });
}
function disparar() {
  if (J.msg || J.disparos <= 0) return;
  J.disparos--; J.balas.push({ x: J.P.x + J.P.dir * 20, y: J.P.y - 30, dir: J.P.dir }); sonar("disparo");
}
function derrotar(e, puntos) { e.vivo = false; e.rev = 300; J.puntos += puntos; }
function moverBalas() {
  J.balas.forEach(b => {
    b.x += b.dir * 8;
    J.enemigos.forEach(e => { if (e.vivo && !b.fin && Math.abs(b.x - e.x) < 26 && Math.abs(b.y - (e.y - 22)) < 30) { derrotar(e, 200); b.fin = true; } });
  });
  J.balas = J.balas.filter(b => !b.fin && b.x > 0 && b.x < MJ.W);
}
function colisiones() {
  J.piezas.forEach(p => {
    if (p.estado !== "cae" && p.estado !== "vuela") return;
    J.enemigos.forEach(e => { if (e.vivo && Math.abs(e.x - p.x) < MJ.PIEZA_W / 2 && p.y > e.y - 46 && p.y - MJ.PIEZA_H < e.y) derrotar(e, 300); });
  });

  if (J.inv > 0) return;
  if (J.enemigos.some(e => e.vivo && e.espera <= 0 && Math.abs(J.P.x - e.x) < 28 && Math.abs(J.P.y - e.y) < 36 && J.P.h < 26)) {
    J.vidas--;
    if (J.vidas <= 0) {
      detenerSonido("cancion_juego"); sonar("derrota_juego");
      J.msg = { titulo: "¡Perdiste las 3 vidas!", lineas: ["Haz clic o presiona Enter para intentarlo de nuevo."], pantalla: "perdiste", pie: "Clic o Enter para intentarlo de nuevo", accion: nuevoJuego };
    } else reiniciarPosiciones(150);
  }
}
function revisarNivel() {
  if (J.puestas < RECETA.length) return;

  J.puntos += 1000;
  const sig = () => { J.vidas = MJ.VIDAS; cargarNivel(J.nivel + 1); J.msg = null; };   // al pasar de nivel se recuperan las vidas
  if (J.nivel === 0) { J.arma = "cacahuate"; J.msg = { titulo: "¡Abriste el cofre de cacahuates!", lineas: ["Ahora tus 3 disparos son cacahuates.", "Clic o Enter para el nivel 2."], pantalla: "gano_cofre", pie: "Clic o Enter para el nivel 2.", accion: sig }; }
  else if (J.nivel < NIVELES.length - 1) J.msg = { titulo: "¡Nivel completado!", lineas: ["Clic o Enter para el siguiente nivel."], pantalla: "gano_cofre", pie: "Clic o Enter para el nivel " + (J.nivel + 2) + ".", accion: sig };
  else {
    detenerSonido("cancion_juego"); sonar("gana_juego");
    // Primero la celebración (lluvia de hamburguesas → una se abre a la mitad) y después la hamburguesa con sus ingredientes
    J.msg = { titulo: "¡Bob Esponja llegó al Crustáceo Cascarudo!", lineas: [], final: true, oculto: true, accion: cerrarMinijuego };
    const mostrarFinal = () => { if (J.msg && J.msg.final) J.msg.oculto = false; };
    if (typeof celebrarVictoria === "function") celebrarVictoria(mostrarFinal, { receta: false, zIndex: 1000 });
    else mostrarFinal();
  }
}

// ---------- DIBUJAR ----------
function dibujar() {
  const c = J.ctx, N = NIVELES[J.nivel], px = MJ.PANEL_X + MJ.PANEL_W / 2;
  if (IMG.crustaceo) cubrir(c, IMG.crustaceo, 0, 0, MJ.W, MJ.H);
  else { const g = c.createLinearGradient(0, 0, 0, MJ.H); g.addColorStop(0, "#3b1e63"); g.addColorStop(1, "#1a0f33"); c.fillStyle = g; c.fillRect(0, 0, MJ.W, MJ.H); }
  for (let i = 0; i <= J.L; i++) { c.fillStyle = "#2a5d9f"; c.fillRect(20, J.pisos[i], 710, 14); c.fillStyle = "#9a6a2e"; c.fillRect(20, J.pisos[i], 710, 4); }
  c.fillStyle = "#4b5563"; c.fillRect(20, MJ.BANDA + 2, 710, 8);                       // banda que lleva el ingrediente a la hamburguesa
  c.strokeStyle = "#e0b030"; c.lineWidth = 4;
  MJ.ESCALERAS.forEach(x => {
    c.beginPath(); c.moveTo(x - 13, J.pisos[0]); c.lineTo(x - 13, J.pisos[J.L]); c.moveTo(x + 13, J.pisos[0]); c.lineTo(x + 13, J.pisos[J.L]);
    for (let y = J.pisos[0] + 12; y < J.pisos[J.L]; y += 16) { c.moveTo(x - 13, y); c.lineTo(x + 13, y); } c.stroke();
  });
  // zona de ensamblaje: la hamburguesa se va armando aquí
  c.fillStyle = "rgba(10,20,45,.78)"; redondo(c, MJ.PANEL_X, 245, MJ.PANEL_W, 325, 14); c.fill();
  c.strokeStyle = "#f7c948"; c.lineWidth = 4; c.stroke();
  c.fillStyle = "#f7c948"; c.font = "17px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = "center";
  c.fillText("TU HAMBURGUESA  " + J.puestas + "/" + RECETA.length, px, 272);
  c.fillStyle = "#e8eef7"; c.fillRect(MJ.PANEL_X + 18, 540, MJ.PANEL_W - 36, 9);
  RECETA.forEach((ing, i) => {                 // huecos vacíos: muestran qué ingrediente falta
    if (J.piezas.some(p => p.slot === i && p.estado === "puesta")) return;
    const h = hueco(i); c.setLineDash([4, 3]); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 1.5; redondo(c, h.x - 80, h.y - 19, 160, 19, 6); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(255,255,255,.6)"; c.font = "11px Arial"; c.textAlign = "center"; c.fillText((i + 1) + ". " + ING_CORTO[ing], h.x, h.y - 5);
  });
  J.piezas.forEach(p => { const puesta = p.estado === "puesta"; dibujarPieza(c, p.ing, p.x, p.y, puesta ? 160 : MJ.PIEZA_W, puesta ? 19 : MJ.PIEZA_H, N, puesta ? ESCALA_PUESTA : ESCALA_ING); });
  J.balas.forEach(b => {
    c.beginPath();
    if (J.arma === "burbuja") { c.fillStyle = "rgba(150,220,255,.55)"; c.strokeStyle = "#fff"; c.lineWidth = 2; c.arc(b.x, b.y, 9, 0, 7); c.fill(); c.stroke(); }
    else { c.fillStyle = "#b5813a"; c.ellipse(b.x, b.y, 11, 7, 0, 0, 7); c.fill(); }
  });
  J.enemigos.forEach(e => { if (e.vivo) dibujarEnemigo(c, e); });
  if (J.P.h > 0) { c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(J.P.x, J.P.y, 18, 5, 0, 0, 7); c.fill(); }   // sombra al saltar
  const enAire = J.P.h > 0 || J.P.vh !== 0;
  let anim = enAire ? ANIM_BOB.saltando : ANIM_BOB.quieto, cuadro = J.animFrame;   // en el aire o en el piso
  if (J.P.escalera && !enAire) { anim = ANIM_BOB.espalda; cuadro = Math.floor(J.P.trepa / 8) % CUADROS_BOB; }   // en la escalera: de espaldas, cambia de cuadro solo al moverse
  if (!(J.inv > 0 && Math.floor(J.inv / 6) % 2)) dibujarPj(c, "bob", J.P.x, J.P.y - J.P.h, J.P.escalera && !enAire ? 1 : J.P.dir, anim + (cuadro + 1));
  c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = 4; c.font = "28px 'Lilita One', 'Arial Black', sans-serif";
  const t = (s, x, al) => { c.textAlign = al; c.strokeText(s, x, 38); c.fillText(s, x, 38); };
  t("PUNTOS: " + J.puntos, 30, "left"); t("NIVEL: " + (J.nivel + 1), 560, "center"); t("VIDAS: " + J.vidas, 720, "center");
  t((J.arma === "burbuja" ? "🫧" : "🥜") + " ×" + J.disparos, 900, "center");
  if (J.msg) dibujarMensaje(c);
}

function dibujarPieza(c, ing, x, y, w, h, N, esc = ESCALA_ING) {
  const panes = ing.startsWith("pan"), img = IMG[imgDe(ing)], png = IMG_ING[ing];
  if (png) {                                 // PNG del ingrediente: completo, sin deformar, apoyado sobre el piso
    const anchoMax = w * esc.ancho, altoMax = h * esc.alto;
    const r = Math.min(anchoMax / png.w, altoMax / png.h), dw = png.w * r, dh = png.h * r;
    if (panes && N && N.panHue) c.filter = N.panHue;
    c.drawImage(png.img, png.x, png.y, png.w, png.h, x - dw / 2, y - dh, dw, dh);
    c.filter = "none";
  } else if (img) { if (panes && N && N.panHue) c.filter = N.panHue; redondo(c, x - w / 2, y - h, w, h, 8); c.save(); c.clip(); cubrir(c, img, x - w / 2, y - h, w, h); c.restore(); c.filter = "none"; }
  else {
    c.fillStyle = panes && N && N.panColor ? N.panColor : ING_COLOR[imgDe(ing)]; redondo(c, x - w / 2, y - h, w, h, 9); c.fill();
    c.strokeStyle = "#3b2a14"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#1b1b1b"; c.font = "11px Arial"; c.textAlign = "center"; c.fillText(ING_CORTO[ing] || ing, x, y - 7);

  }
}
function dibujarPj(c, tipo, x, y, dir, cuadro) {   // cuadro = nombre de la imagen de animación (opcional)
  const t = TAMANO[tipo], anim = cuadro && IMG[cuadro], img = IMG[tipo];
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  if (anim) {                                // sprite PNG sin fondo: completo, sin recortar, con los pies en el piso
    const r = Math.min(t.w * 1.3 / anim.width, t.h * 1.3 / anim.height), dw = anim.width * r, dh = anim.height * r;
    c.drawImage(anim, -dw / 2, -dh, dw, dh);
  } else if (img) cubrir(c, img, -t.w / 2, -t.h, t.w, t.h);
  else {
    c.fillStyle = COLOR_PJ[tipo]; redondo(c, -t.w / 2, -t.h, t.w, t.h, 8); c.fill(); c.strokeStyle = "#222"; c.lineWidth = 2; c.stroke();
    if (tipo === "bob") { c.fillStyle = "#8b5a2b"; c.fillRect(-t.w / 2 + 1, -t.h * .3, t.w - 2, t.h * .3 - 1); }
    c.fillStyle = "#fff"; c.beginPath(); c.arc(-8, -t.h * .72, 7, 0, 7); c.arc(8, -t.h * .72, 7, 0, 7); c.fill();
    c.fillStyle = tipo === "robot" ? "#e00" : "#000"; c.beginPath(); c.arc(-6, -t.h * .72, 3, 0, 7); c.arc(10, -t.h * .72, 3, 0, 7); c.fill();
  }
  c.restore();
}
function dibujarEnemigo(c, e) {              // camina hacia ambos lados con un saltito y, en la escalera, de espaldas
  const im = IMG_ENE[e.tipo];
  if (!im || !im.frente) { dibujarPj(c, e.tipo, e.x, e.y, e.dir); return; }   // sin imagen: la figura de color
  const t = TAMANO[e.tipo], fase = e.paso * PASO.largo;
  const s = e.escalera ? im.espalda : im.frente;
  const r = Math.min(t.w * 1.25 / s.w, t.h * 1.25 / s.h), dw = s.w * r, dh = s.h * r;
  let dx = 0, dy = 0, giro = 0, voltear = 1;
  if (e.escalera) {                          // trepando: se balancea de lado a lado al bajar cada peldaño
    dx = Math.sin(fase) * 2.5; giro = Math.sin(fase) * PASO.inclinacion * 0.7;
  } else {
    voltear = e.dir * MIRA_A[e.tipo];        // espejo para mirar hacia donde camina
    if (e.paso > 0) { dy = -Math.abs(Math.sin(fase)) * PASO.rebote; giro = Math.sin(fase) * PASO.inclinacion; }
  }
  c.save(); c.translate(e.x + dx, e.y + dy); c.rotate(giro); c.scale(voltear, 1);
  c.drawImage(s.img, s.x, s.y, s.w, s.h, -dw / 2, -dh, dw, dh);
  c.restore();
}
function dibujarMensaje(c) {
  const m = J.msg; if (m.oculto) return;   // la celebración aún se está viendo encima
  if (m.final && IMG.crustaceo) cubrir(c, IMG.crustaceo, 0, 0, MJ.W, MJ.H);
  c.fillStyle = "rgba(0,0,0,.78)"; c.fillRect(0, 0, MJ.W, MJ.H);
  c.fillStyle = "#1b2a41"; c.strokeStyle = "#f7c948"; c.lineWidth = 6; redondo(c, 100, 70, 760, 460, 24); c.fill(); c.stroke();
  if (m.pantalla && IMG[m.pantalla]) {      // la imagen ya trae el texto
    contener(c, IMG[m.pantalla], 115, 85, 730, m.pie ? 380 : 430);
    if (m.pie) avisoContinuar(c, m.pie, 480, 498);
    return;
  }
  c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "34px 'Lilita One', 'Arial Black', sans-serif"; c.fillText(m.titulo, 480, 125);
  c.font = "20px Arial"; m.lineas.forEach((l, i) => c.fillText(l, 480, 190 + i * 30));
  if (m.img) { if (IMG[m.img]) contener(c, IMG[m.img], 300, 240, 360, 270); else { c.font = "90px Arial"; c.fillText("🧰", 480, 360); } }
  if (m.final) {
    const orden = RECETA.flat();                          // de abajo hacia arriba
    orden.forEach((ing, i) => {
      const y = 500 - i * 26; dibujarPieza(c, ing, 300, y, 190, 24, NIVELES[2], ESCALA_PUESTA);
      c.fillStyle = "#fff"; c.font = "16px Arial"; c.textAlign = "left"; c.fillText((i + 1) + ". " + ING_NOMBRE[ing], 440, y - 6);
    });
    c.textAlign = "center";
  }
  avisoContinuar(c, m.final ? "Clic o Enter para salir" : "Clic o Enter para continuar", 480, m.final ? 532 : 505);   // al final, sobre el borde para no tapar la lista
}
function avisoContinuar(c, texto, x, y) {   // botón rosa con borde oscuro (mismo estilo que SALIR) que late suavemente
  const s = 1 + Math.sin(performance.now() / 260) * 0.035;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.font = "22px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText("▶ " + texto).width + 56, h = 44;
  c.fillStyle = "#3b2a5a"; redondo(c, -w / 2, -h / 2 + 5, w, h, h / 2); c.fill();            // sombra de abajo
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, "#ffb3e0"); g.addColorStop(0.45, "#ff9fd6"); g.addColorStop(1, "#e86fb8");
  c.fillStyle = g; redondo(c, -w / 2, -h / 2, w, h, h / 2); c.fill();
  c.lineWidth = 4; c.strokeStyle = "#3b2a5a"; c.stroke();
  c.fillStyle = "rgba(255,255,255,.4)"; redondo(c, -w / 2 + 14, -h / 2 + 5, w - 28, 6, 3); c.fill();   // brillo
  c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = "#3b2a5a"; c.strokeText("▶ " + texto, 0, 1);
  c.fillStyle = "#fff"; c.fillText("▶ " + texto, 0, 1);
  c.restore();
}

// ---------- VENTANA Y CONTROLES ----------
function continuarMensaje() { if (J.msg && !J.msg.oculto) { const a = J.msg.accion; J.msg = null; a(); } }
function crearUI() {
  if (J.velo) return;
  const v = document.createElement("div"); v.id = "veloJuego"; v.className = "oculto";
  v.innerHTML = '<div id="cajaJuego"><canvas id="lienzoJuego" width="960" height="600"></canvas>' +
    '<button id="btnSalirJuego">SALIR</button>' +
    '<p id="ayudaJuego">← ↑ → ↓ o W A S D: mover · ESPACIO: saltar · Z o X: disparar · SALTA sobre un ingrediente para hacerlo caer</p></div>';
  document.body.appendChild(v); J.velo = v; J.ctx = v.querySelector("canvas").getContext("2d");
  v.querySelector("canvas").addEventListener("click", continuarMensaje);
  v.querySelector("#btnSalirJuego").addEventListener("click", cerrarMinijuego);
  window.addEventListener("keydown", e => {
    if (!J.activo || !TECLAS_JUEGO.includes(e.code)) return;
    e.preventDefault(); J.teclas[e.code] = true;
    if (e.code === "Space" && !e.repeat) saltar();
    if ((e.code === "KeyZ" || e.code === "KeyX") && !e.repeat) disparar();
    if (e.code === "Enter") continuarMensaje();
  });
  window.addEventListener("keyup", e => { J.teclas[e.code] = false; });
}
function bucle(t) {
  if (!J.activo) return;
  J.acu += Math.min(100, t - J.ult); J.ult = t;
  while (J.acu >= 16.67) { actualizar(); J.acu -= 16.67; }
  dibujar(); requestAnimationFrame(bucle);
}
function abrirMinijuego() {
  crearUI(); if (document.activeElement) document.activeElement.blur();
  J.velo.classList.remove("oculto"); J.activo = true; J.teclas = {};
  document.dispatchEvent(new Event("minijuego-abierto"));
  nuevoJuego(); J.ult = performance.now(); J.acu = 0; requestAnimationFrame(bucle);
}
function cerrarMinijuego() {
  if (typeof cancelarCelebracion === "function") cancelarCelebracion();
  J.activo = false; J.velo.classList.add("oculto");
  ["cancion_juego", "gana_juego", "derrota_juego"].forEach(detenerSonido);
  document.dispatchEvent(new Event("minijuego-cerrado"));
}