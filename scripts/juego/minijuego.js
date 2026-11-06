// ===== minijuego.js =====  CANGREBURGUER
// ---------- CONFIGURACIÓN ----------
const CARPETA_IMG = "assets/juego/";        
const IMAGENES = [
  // Animaciones de Bob Esponja
  "bod_esponja_quiero_1", "bod_esponja_quiero_2", "bod_esponja_quiero_3", "bod_esponja_quiero_4",
  "bod_esponja_saltando_1", "bod_esponja_saltando_2", "bod_esponja_saltando_3", "bod_esponja_saltando_4",
  // Enemigos e ingredientes
  "plankton", "karen", "robot", "pan_de_algas_1", "pan_de_algas_2", "carne", "lechuga", "queso", "cebolla",
  "tomate", "salsa_roja", "salsa_amarilla", "pepinillos", "corazon", "espatula", "cofre_de_cacahuates", "fondo_crustaceo_cascarudo"
];

const TAMANO = { bob: { w: 46, h: 58 }, plankton: { w: 38, h: 46 }, karen: { w: 46, h: 50 }, robot: { w: 46, h: 54 } };
const COLOR_PJ = { bob: "#f7e03c", plankton: "#2e9e4f", karen: "#4a90c2", robot: "#8a949e" };
const ING_COLOR = { pan: "#e9a23b", pan_de_algas_1: "#e9a23b", pan_de_algas_2: "#e9a23b", carne: "#7a2e1d", lechuga: "#4caf50", queso: "#ffd23f", cebolla: "#e8d5f0", tomate: "#e53935",
  ketchup: "#c62828", mostaza: "#e6b800", pepinillos: "#6a9a2a", corazon: "#ff4d8d", espatula: "#9aa5b1" };
const ING_NOMBRE = { pan_inf: "Pan de algas (pan inferior)", carne: "Carne de res", lechuga: "Lechuga de mar", queso: "Queso de mar",
  cebolla: "Cebolla de mar", tomate: "Tomate de mar", ketchup: "Kétchup de mar", mostaza: "Mostaza de mar",
  pepinillos: "Pepinillos encurtidos de mar", pan_sup: "Pan de algas (pan superior)", corazon: "Corazón de amor", espatula: "Espátula para voltear" };
const MJ = { W: 960, H: 600, PIEZA_W: 96, PIEZA_H: 22, PISOS: [150, 290, 430], BANDA: 500, LIMITE_X: 715,
  ESCALERAS: [60, 390, 700], PANEL_X: 745, PANEL_W: 200, VEL_JUGADOR: 3, DISPAROS: 3, VIDAS: 3, SALTO: 7.5, GRAVEDAD: 0.55 };

const FILAS = [["pepinillos", "pan_sup", "corazon", "espatula"], ["cebolla", "tomate", "ketchup", "mostaza"], ["pan_inf", "carne", "lechuga", "queso"]];
const COLS_X = [165, 295, 495, 625];
const RECETA = ["pan_inf", "carne", "lechuga", "queso", "cebolla", "tomate", "ketchup", "mostaza", "pepinillos", "pan_sup", "corazon", "espatula"];

const ING_CORTO = { pan_inf: "Pan inf.", carne: "Carne", lechuga: "Lechuga", queso: "Queso", cebolla: "Cebolla", tomate: "Tomate",
  ketchup: "Kétchup", mostaza: "Mostaza", pepinillos: "Pepinillos", pan_sup: "Pan sup.", corazon: "Corazón", espatula: "Espátula" };
const NIVELES = [
  { enemigos: ["plankton", "karen"], velEnemigo: 1.3 },
  { enemigos: ["plankton", "karen", "robot"], velEnemigo: 1.6 },
  { enemigos: ["plankton", "robot", "robot", "karen"], velEnemigo: 1.9, panColor: "#8e5bd6", panHue: "hue-rotate(200deg)" },
];

// ---------- CARGA DE IMÁGENES INTELIGENTE (PNG -> JPG -> JPEG) ----------
const IMG = {};
IMAGENES.forEach(n => { 
  const i = new Image(); 
  i.onload = () => { IMG[n] = i; }; 
  
  i.onerror = () => {
    const j = new Image();
    j.onload = () => { IMG[n] = j; };
    
    j.onerror = () => {
      const k = new Image();
      k.onload = () => { IMG[n] = k; };
      
      k.onerror = () => {
        console.error(`❌ ERROR: No se encontró la imagen "${n}" ni en .png, .jpg o .jpeg dentro de "${CARPETA_IMG}"`);
      };
      k.src = CARPETA_IMG + n + ".jpeg";
    };
    j.src = CARPETA_IMG + n + ".jpg";
  };
  
  i.src = CARPETA_IMG + n + ".png"; 
});

const imgDe = ing => {
  if (ing === "pan_inf") return "pan_de_algas_1";
  if (ing === "pan_sup") return "pan_de_algas_2";
  if (ing === "ketchup") return "salsa_roja";        
  if (ing === "mostaza") return "salsa_amarilla";    
  return ing;
};

function cubrir(c, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function redondo(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }

// ---------- ESTADO ----------
const J = { activo: false, nivel: 0, puntos: 0, vidas: 3, arma: "burbuja", disparos: 3, P: null, enemigos: [], balas: [], cols: [],
  L: 0, pisos: [], msg: null, teclas: {}, inv: 0, ctx: null, ult: 0, acu: 0, velo: null,
  animFrame: 0, animTimer: 0 }; // Variables para la animación de Bob

const TECLAS_JUEGO = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD", "KeyZ", "KeyX", "Enter"];
const minijuegoActivo = () => J.activo;

function indicePiso(y) { return J.pisos.findIndex(p => Math.abs(p - y) < 0.5); }
function avanzarY(y, d) {
  let ny = Math.max(J.pisos[0], Math.min(J.pisos[J.L], y + d));
  for (let i = 0; i <= J.L; i++) if (Math.abs(y - J.pisos[i]) > 0.01 && (y - J.pisos[i]) * (ny - J.pisos[i]) <= 0) { ny = J.pisos[i]; break; }
  return ny;
}

// ---------- NIVELES ----------
const hueco = i => ({ x: MJ.PANEL_X + MJ.PANEL_W / 2, y: 540 - i * 20 });
function cargarNivel(n) {
  J.nivel = n; J.pisos = MJ.PISOS.slice(); J.L = J.pisos.length - 1; J.puestas = 0;
  J.piezas = FILAS.flatMap((fila, r) => fila.map((ing, k) => ({ ing, fila: r, x: COLS_X[k], y: J.pisos[r], estado: "fila", slot: RECETA.indexOf(ing) })));
  J.disparos = MJ.DISPAROS; J.balas = []; reiniciarPosiciones(120);
}

function reiniciarPosiciones(invulnerable) {
  J.P = { x: MJ.W / 2, y: J.pisos[0], dir: -1, h: 0, vh: 0, alto: 0 };
  J.enemigos = NIVELES[J.nivel].enemigos.map((t, i) => ({ tipo: t, x: i % 2 ? MJ.ESCALERAS[2] : MJ.ESCALERAS[0], y: J.pisos[0], vivo: true, rev: 0, sube: 0, dir: 1, espera: 90 + i * 100 }));
}
function nuevoJuego() {
  J.vidas = MJ.VIDAS; J.puntos = 0; J.arma = "burbuja"; J.msg = null; cargarNivel(0);
  sonar("cancion_juego");
}

// ---------- ACTUALIZAR ----------
function actualizar() {
  if (J.msg) return;
  if (J.inv > 0) J.inv--;
  
  // 🔥 CONTROL DE VELOCIDAD DE LA ANIMACIÓN DE BOB
  J.animTimer++;
  if (J.animTimer >= 6) { // Cambia de imagen cada 6 frames (unas 10 veces por segundo)
    J.animTimer = 0;
    J.animFrame = (J.animFrame + 1) % 4; // Pasa de la imagen 1 a la 4 en bucle
  }

  moverJugador(); moverPiezas(); moverEnemigos(); moverBalas(); colisiones(); revisarNivel();
}

function moverPiezas() {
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

function pisoCercano(y) {
  for (let i = 0; i <= J.L; i++) if (Math.abs(J.pisos[i] - y) <= 9) return i;
  return -1;
}
function moverJugador() {
  const P = J.P, T = J.teclas, v = MJ.VEL_JUGADOR;
  const dx = ((T.ArrowRight || T.KeyD) ? 1 : 0) - ((T.ArrowLeft || T.KeyA) ? 1 : 0);
  const dy = ((T.ArrowDown || T.KeyS) ? 1 : 0) - ((T.ArrowUp || T.KeyW) ? 1 : 0);
  
  if (dx) P.dir = dx; 
  
  if (P.h > 0 || P.vh > 0) {
    P.x = Math.max(30, Math.min(MJ.LIMITE_X, P.x + dx * v));
    P.h += P.vh; P.vh -= MJ.GRAVEDAD;
    if (P.h <= 0) { P.h = 0; P.vh = 0; aterrizar(); }
    return;
  }
  if (!dy) P.alto = 0;
  const f = pisoCercano(P.y), esc = MJ.ESCALERAS.find(x => Math.abs(P.x - x) <= 16);
  if (dy && dy !== P.alto && esc !== undefined && (f < 0 || (dy < 0 && f > 0) || (dy > 0 && f < J.L))) {
    P.x = esc; P.y = avanzarY(P.y, dy * v);
    if (indicePiso(P.y) >= 0) P.alto = dy;
  } else if (dx && f >= 0) { P.y = J.pisos[f]; P.x = Math.max(30, Math.min(MJ.LIMITE_X, P.x + dx * v)); }
}
function saltar() {
  const P = J.P, f = pisoCercano(P.y);
  if (J.msg || P.h > 0 || P.vh > 0 || f < 0) return;
  P.y = J.pisos[f]; P.vh = MJ.SALTO;
}
function aterrizar() {
  const f = pisoCercano(J.P.y); if (f < 0) return;
  J.piezas.forEach(p => { if (p.estado === "fila" && p.fila === f && Math.abs(J.P.x - p.x) < MJ.PIEZA_W / 2) p.estado = "cae"; });
}

function moverEnemigos() {
  const v = NIVELES[J.nivel].velEnemigo;
  J.enemigos.forEach(e => {
    if (!e.vivo) { if (--e.rev <= 0) { e.vivo = true; e.x = e.x < 380 ? 60 : 700; e.y = J.pisos[0]; e.sube = 0; e.espera = 60; } return; }
    if (e.espera > 0) { e.espera--; return; }
    const f = indicePiso(e.y);
    if (f < 0) { e.y = avanzarY(e.y, e.sube * v); return; }
    const obj = Math.min(J.L, Math.max(0, Math.round((J.P.y - J.pisos[0]) / (J.pisos[1] - J.pisos[0]))));
    if (f === obj) { const d = J.P.x - e.x; if (Math.abs(d) > v) { e.dir = Math.sign(d); e.x += e.dir * v; } }
    else {
      const lx = MJ.ESCALERAS.reduce((a, b) => Math.abs(b - e.x) < Math.abs(a - e.x) ? b : a);
      if (Math.abs(lx - e.x) > v) { e.dir = Math.sign(lx - e.x); e.x += e.dir * v; }
      else { e.x = lx; e.sube = obj < f ? -1 : 1; e.y = avanzarY(e.y, e.sube * v); }
    }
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
      J.msg = { titulo: "¡Perdiste las 3 vidas!", lineas: ["Haz clic o presiona Enter para intentarlo de nuevo."], accion: nuevoJuego };
    } else reiniciarPosiciones(150);
  }
}
function revisarNivel() {
  if (J.puestas < RECETA.length) return;

  J.puntos += 1000;
  
  const sig = () => { 
    J.vidas = MJ.VIDAS; // Restablece vidas al pasar de nivel
    cargarNivel(J.nivel + 1); 
    J.msg = null; 
  };
  
  if (J.nivel === 0) { 
    J.arma = "cacahuate"; 
    J.msg = { 
      titulo: "¡Abriste el cofre de cacahuates!", 
      lineas: ["Ahora tus 3 disparos son cacahuates.", "Clic o Enter para el nivel 2."], 
      img: "cofre_de_cacahuates", 
      accion: sig 
    }; 
  }
  else if (J.nivel < NIVELES.length - 1) { 
    J.msg = { titulo: "¡Nivel completado!", lineas: ["Clic o Enter para el siguiente nivel."], accion: sig }; 
  }
  else {
    detenerSonido("cancion_juego"); sonar("gana_juego");
    J.msg = { titulo: "¡Bob Esponja llegó al Crustáceo Cascarudo!", lineas: [], final: true, accion: cerrarMinijuego };
  }
}

// ---------- DIBUJAR ----------
function dibujar() {
  const c = J.ctx, N = NIVELES[J.nivel], px = MJ.PANEL_X + MJ.PANEL_W / 2;
  
  if (IMG.fondo_crustaceo_cascarudo) cubrir(c, IMG.fondo_crustaceo_cascarudo, 0, 0, MJ.W, MJ.H);
  else { const g = c.createLinearGradient(0, 0, 0, MJ.H); g.addColorStop(0, "#3b1e63"); g.addColorStop(1, "#1a0f33"); c.fillStyle = g; c.fillRect(0, 0, MJ.W, MJ.H); }
  
  for (let i = 0; i <= J.L; i++) { c.fillStyle = "#2a5d9f"; c.fillRect(20, J.pisos[i], 710, 14); c.fillStyle = "#9a6a2e"; c.fillRect(20, J.pisos[i], 710, 4); }
  c.fillStyle = "#4b5563"; c.fillRect(20, MJ.BANDA + 2, 710, 8);
  c.strokeStyle = "#e0b030"; c.lineWidth = 4;
  MJ.ESCALERAS.forEach(x => {
    c.beginPath(); c.moveTo(x - 13, J.pisos[0]); c.lineTo(x - 13, J.pisos[J.L]); c.moveTo(x + 13, J.pisos[0]); c.lineTo(x + 13, J.pisos[J.L]);
    for (let y = J.pisos[0] + 12; y < J.pisos[J.L]; y += 16) { c.moveTo(x - 13, y); c.lineTo(x + 13, y); } c.stroke();
  });
  
  FILAS.forEach((fila, r) => [0, 2].forEach(k => {
    const a = COLS_X[k], b = COLS_X[k + 1], salsas = [fila[k], fila[k + 1]].every(i => i === "ketchup" || i === "mostaza");
    c.setLineDash([5, 4]); c.strokeStyle = salsas ? "#f7c948" : "rgba(255,255,255,.3)"; c.lineWidth = 2;
    redondo(c, a - MJ.PIEZA_W / 2 - 6, J.pisos[r] - MJ.PIEZA_H - 8, b - a + MJ.PIEZA_W + 12, MJ.PIEZA_H + 12, 10); c.stroke(); c.setLineDash([]);
    if (salsas) { c.fillStyle = "#f7c948"; c.font = "bold 12px Arial"; c.textAlign = "center"; c.fillText("SALSAS", (a + b) / 2, J.pisos[r] - MJ.PIEZA_H - 14); }
  }));
  
  c.fillStyle = "rgba(10,20,45,.78)"; redondo(c, MJ.PANEL_X, 245, MJ.PANEL_W, 325, 14); c.fill();
  c.strokeStyle = "#f7c948"; c.lineWidth = 4; c.stroke();
  c.fillStyle = "#f7c948"; c.font = "17px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = "center";
  c.fillText("TU HAMBURGUESA  " + J.puestas + "/" + RECETA.length, px, 272);
  c.fillStyle = "#e8eef7"; c.fillRect(MJ.PANEL_X + 18, 540, MJ.PANEL_W - 36, 9);
  
  RECETA.forEach((ing, i) => {
    if (J.piezas.some(p => p.slot === i && p.estado === "puesta")) return;
    const h = hueco(i); c.setLineDash([4, 3]); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 1.5; redondo(c, h.x - 80, h.y - 19, 160, 19, 6); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(255,255,255,.6)"; c.font = "11px Arial"; c.textAlign = "center"; c.fillText((i + 1) + ". " + ING_CORTO[ing], h.x, h.y - 5);
  });
  
  J.piezas.forEach(p => { 
    const puesta = p.estado === "puesta"; 
    dibujarPieza(c, p.ing, p.x, p.y, puesta ? 160 : MJ.PIEZA_W, puesta ? 19 : MJ.PIEZA_H, N); 
  });
  
  J.balas.forEach(b => {
    c.beginPath();
    if (J.arma === "burbuja") { c.fillStyle = "rgba(150,220,255,.55)"; c.strokeStyle = "#fff"; c.lineWidth = 2; c.arc(b.x, b.y, 9, 0, 7); c.fill(); c.stroke(); }
    else { c.fillStyle = "#b5813a"; c.ellipse(b.x, b.y, 11, 7, 0, 0, 7); c.fill(); }
  });
  
  J.enemigos.forEach(e => { if (e.vivo) dibujarPj(c, e.tipo, e.x, e.y, e.dir); });
  if (J.P.h > 0) { c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(J.P.x, J.P.y, 18, 5, 0, 0, 7); c.fill(); }
  
  // 🔥 LÓGICA PARA ELEGIR LA ANIMACIÓN DE BOB
  let imgBobActual = "";
  if (J.P.h > 0 || J.P.vh !== 0) {
    // Si está en el aire o saltando
    imgBobActual = "bod_esponja_saltando_" + (J.animFrame + 1);
  } else {
    // Si está en el suelo
    imgBobActual = "bod_esponja_quiero_" + (J.animFrame + 1);
  }

  if (!(J.inv > 0 && Math.floor(J.inv / 6) % 2)) {
    dibujarPj(c, "bob", J.P.x, J.P.y - J.P.h, J.P.dir, imgBobActual); // Le pasamos la imagen de la animación
  }
  
  c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = 4; c.font = "28px 'Lilita One', 'Arial Black', sans-serif";
  const t = (s, x, al) => { c.textAlign = al; c.strokeText(s, x, 38); c.fillText(s, x, 38); };
  t("PUNTOS: " + J.puntos, 30, "left"); t("NIVEL: " + (J.nivel + 1), 560, "center"); t("VIDAS: " + J.vidas, 720, "center");
  t((J.arma === "burbuja" ? "🫧" : "🥜") + " ×" + J.disparos, 900, "center");
  if (J.msg) dibujarMensaje(c);
}

function dibujarPieza(c, ing, x, y, w, h, N) {
  const panes = ing.startsWith("pan"), img = IMG[imgDe(ing)];
  if (img) { 
    if (panes && N && N.panHue) c.filter = N.panHue; 
    cubrir(c, img, x - w / 2, y - h, w, h);
    c.filter = "none"; 
  } else {
    c.fillStyle = panes && N && N.panColor ? N.panColor : ING_COLOR[imgDe(ing)] || ING_COLOR["pan"]; 
    redondo(c, x - w / 2, y - h, w, h, 9); c.fill();
    c.strokeStyle = "#3b2a14"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#1b1b1b"; c.font = "11px Arial"; c.textAlign = "center"; c.fillText(ING_CORTO[ing] || ing, x, y - 7);
  }
}

// 🔥 SE AGREGA EL PARÁMETRO imgForzada PARA ACEPTAR LAS ANIMACIONES
function dibujarPj(c, tipo, x, y, dir, imgForzada) {
  const t = TAMANO[tipo];
  const img = imgForzada ? IMG[imgForzada] : IMG[tipo];
  
  c.save(); 
  c.translate(x, y); 
  if (dir < 0) c.scale(-1, 1); 
  
  if (img) {
    cubrir(c, img, -t.w / 2, -t.h, t.w, t.h);
  } else {
    // Respaldo de color si no hay imagen
    c.fillStyle = COLOR_PJ[tipo]; redondo(c, -t.w / 2, -t.h, t.w, t.h, 8); c.fill(); c.strokeStyle = "#222"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(-8, -t.h * .72, 7, 0, 7); c.arc(8, -t.h * .72, 7, 0, 7); c.fill();
    c.fillStyle = "#000"; c.beginPath(); c.arc(-6, -t.h * .72, 3, 0, 7); c.arc(10, -t.h * .72, 3, 0, 7); c.fill();
  }
  c.restore();
}

function dibujarMensaje(c) {
  const m = J.msg; 
  if (m.final && IMG.fondo_crustaceo_cascarudo) cubrir(c, IMG.fondo_crustaceo_cascarudo, 0, 0, MJ.W, MJ.H);
  
  c.fillStyle = "rgba(0,0,0,.78)"; c.fillRect(0, 0, MJ.W, MJ.H);
  c.fillStyle = "#1b2a41"; c.strokeStyle = "#f7c948"; c.lineWidth = 6; redondo(c, 100, 70, 760, 460, 24); c.fill(); c.stroke();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "34px 'Lilita One', 'Arial Black', sans-serif"; c.fillText(m.titulo, 480, 125);
  c.font = "20px Arial"; m.lineas.forEach((l, i) => c.fillText(l, 480, 190 + i * 30));
  
  if (m.img) { 
    if (IMG[m.img]) cubrir(c, IMG[m.img], 400, 260, 160, 160); 
    else { c.font = "90px Arial"; c.fillText("🧰", 480, 360); } 
  }
  
  if (m.final) {
    const orden = RECETA.flat();
    orden.forEach((ing, i) => {
      const y = 500 - i * 26; dibujarPieza(c, ing, 300, y, 190, 24, NIVELES[2]);
      c.fillStyle = "#fff"; c.font = "16px Arial"; c.textAlign = "left"; c.fillText((i + 1) + ". " + ING_NOMBRE[ing], 440, y - 6);
    });
    c.textAlign = "center";
  }
  c.fillStyle = "#54d6a2"; c.font = "18px Arial"; c.fillText(m.final ? "Haz clic o presiona Enter para salir" : "", 480, 520);
}

function continuarMensaje() { if (J.msg) { const a = J.msg.accion; J.msg = null; a(); } }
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
  J.activo = false; J.velo.classList.add("oculto");
  ["cancion_juego", "gana_juego", "derrota_juego"].forEach(detenerSonido);
  document.dispatchEvent(new Event("minijuego-cerrado"));
}