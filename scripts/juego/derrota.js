// ===== derrota.js =====  CINEMÁTICA DE DERROTA DE AQUA BOMB
// Se ejecuta cuando se acaba el tiempo, ANTES de la pantalla perdiste_juego1.png:
//   juego congelado → Plankton entra corriendo (correr0–6) → toma y arroja la bomba (arrojamiento0–9)
//   → la bomba sale de sus manos tras arrojamiento6 y vuela al centro → "Bomb Animation.lottie" (mecha y
//   explosión) → en el último fotograma de la explosión la interfaz sale despedida → negro → perdiste.
//
// Todo va con UNA sola línea de tiempo (un requestAnimationFrame): cada etapa empieza donde termina la
// anterior y la animación Lottie se avanza fotograma a fotograma desde aquí (no corre por su cuenta).
(function () {
  "use strict";

  // ---------- CONFIGURACIÓN ----------
  const FPS_CORRER = 11, FPS_ARROJAR = 10;      // velocidad uniforme de cada secuencia de imágenes
  const VUELTAS_CORRER = 2;                     // veces que se repite correr0→correr6 mientras avanza
  const T = { congelar: 400, vuelo: 900, mecha: 2400, explosion: 800, destruccion: 1900, negro: 400, aparicion: 900 };
  // Bomb Animation.lottie (60 fps): la mecha arde del fotograma 0 al 459 y la explosión va del 459 al 487
  // (después ya no se ve nada). La mecha se reproduce acelerada y la explosión un poco más lenta (≈ 0,6×).
  const F_EXPLOSION = 459, F_FIN_EXPLOSION = 487;   // F_FIN_EXPLOSION = sincroniza la destrucción
  const ALTO_PLANKTON = 0.34;                   // alto visible del personaje = 34 % de la pantalla
  const ANCHO_BOMBA_CENTRO = 0.26;              // ancho de la bomba en el centro = 26 % del alto de la pantalla

  // ---------- MEDIDAS DE LAS IMÁGENES (en píxeles de los PNG originales, sin el margen transparente) ----------
  // Todos los fotogramas de correr y arrojamiento miden 600 × 896 y comparten el mismo encuadre.
  const FOTO = { w: 600, h: 896, pies: 790, cabeza: 150 };
  // Bomba dentro de arrojamiento6.png (último fotograma en que la tiene): recorte con la chispa incluida
  // y su cuerpo (para alinearla con la bomba de la animación Lottie).
  const RECORTE = { x: 445, y: 198, w: 155, h: 206 }, CUERPO6 = { cx: 523, cy: 329, w: 122 };
  // Bomba en el primer fotograma de Bomb Animation.lottie (lienzo de 500 × 500)
  const LOTTIE = { w: 500, h: 500, cuerpo: { cx: 233, cy: 277, w: 186 } };

  // Elementos de la interfaz que salen despedidos, con los colores de sus fragmentos
  const OBJETIVOS = [
    { sel: "#bomba",         colores: ["#2c3e66", "#4a5d8a", "#8a94a8", "#1b2236", "#d9a441"] },
    { sel: "#instrucciones", colores: ["#f4c97a", "#e0a956", "#9a6a2e", "#c98f45"] },
    { sel: "#zonaAlix",      colores: ["#ff9fd6", "#fffdf5", "#9a6a2e"] },
    { sel: "#consolaCodigo", colores: ["#1b2a44", "#0f1a2e", "#e3b25a", "#3a5277"] },
    { sel: "#consolaSalida", colores: ["#1b2a44", "#7d5cc4", "#b9a3f0", "#0f1a2e"] },
    { sel: "#titulo",        colores: ["#f7d74a", "#d9a441", "#1f3a6b"] },
    { sel: "#relojTotal",    colores: ["#f7d74a", "#2e5fa8", "#1f2d4d"] },
    { sel: "#restantesCaja", colores: ["#c7b3f5", "#3b2a5a"] },
    { sel: "#btnJuego",      colores: ["#ff9fd6", "#3b2a5a"] },
    { sel: "#btnCerrar",     colores: ["#f7c948", "#3b2a14"] },
  ];

  // ---------- utilidades ----------
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const tramo = (t, a, b) => lim((t - a) / (b - a));
  const suave = u => u * u * (3 - 2 * u);
  const sale = u => 1 - Math.pow(1 - u, 3);
  const entraSale = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const mezcla = (a, b, u) => a + (b - a) * u;
  const azar = (a, b) => a + Math.random() * (b - a);

  // ---------- precarga ----------
  const cargarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const imagenes = Promise.all([
    Promise.all(Array.from({ length: 7 }, (_, i) => cargarImg(`assets/correr${i}.png`))),
    Promise.all(Array.from({ length: 10 }, (_, i) => cargarImg(`assets/arrojamiento${i}.png`))),
  ]);
  // La animación se guarda como texto: lottie-web modifica los datos al usarlos, así que se parsea cada vez
  const datosBomba = LottieZip.cargarParaLottieWeb("assets/Bomb Animation.lottie", window.BOMBA_LOTTIE_B64)
    .then(a => JSON.stringify(a)).catch(e => { console.warn("No se pudo cargar Bomb Animation.lottie:", e); return null; });

  let escena = null;    // solo una cinemática a la vez

  function derrotaCinematica(alNegro) {
    if (escena) return;
    escena = { activa: true, raf: 0, restaurar: [], lottie: null };
    const capa = document.createElement("div");
    capa.id = "derrotaCine";
    capa.innerHTML = '<canvas class="lienzo" id="derrotaFondo"></canvas><div id="derrotaBomba"></div>' +
      '<canvas class="lienzo" id="derrotaFx"></canvas><div id="derrotaNegro"></div>';
    document.body.appendChild(capa);
    escena.capa = capa;
    const fondo = capa.querySelector("#derrotaFondo"), fx = capa.querySelector("#derrotaFx");
    const gF = fondo.getContext("2d"), gX = fx.getContext("2d");
    const cajaBomba = capa.querySelector("#derrotaBomba"), negro = capa.querySelector("#derrotaNegro");

    let W = 0, H = 0, L = {};
    function medir() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      for (const [c, g] of [[fondo, gF], [fx, gX]]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
      // Plankton: pies apoyados justo encima del recuadro de instrucciones; termina junto a la bomba del juego
      const instr = document.getElementById("instrucciones").getBoundingClientRect();
      const bomba = document.getElementById("bomba").getBoundingClientRect();
      const s = H * ALTO_PLANKTON / (FOTO.pies - FOTO.cabeza);
      const suelo = instr.top + H * .015;
      const y = Math.max(-FOTO.cabeza * s * .5, suelo - FOTO.pies * s);
      const xFin = lim(bomba.left + bomba.width * .42 - FOTO.w * s / 2, 0, W - FOTO.w * s);
      // Bomba en el centro (caja de la animación Lottie): su cuerpo queda en el centro de la pantalla
      const lado = Math.min(H * ANCHO_BOMBA_CENTRO * LOTTIE.w / LOTTIE.cuerpo.w, W * .75);
      const k = lado / LOTTIE.w;
      L = { s, y, xIni: -FOTO.w * s, xFin, lado, cajaX: W / 2 - LOTTIE.cuerpo.cx * k, cajaY: H / 2 - LOTTIE.cuerpo.cy * k,
            escalaFinBomba: LOTTIE.cuerpo.w * k / CUERPO6.w };
      Object.assign(cajaBomba.style, { left: L.cajaX + "px", top: L.cajaY + "px", width: lado + "px", height: lado + "px" });
    }
    medir(); addEventListener("resize", medir); escena.medir = medir;

    // Espera recursos (normalmente ya están: se cargan al abrir la página)
    const limite = new Promise(r => setTimeout(() => r("tiempo"), 2000));
    Promise.race([Promise.all([imagenes, datosBomba]), limite]).then(async res => {
      if (!escena || !escena.activa) return;
      if (res === "tiempo") return terminar();                     // sin recursos: directo a la pantalla de derrota
      const [[correr, arrojar], datos] = res;
      if (correr.some(i => !i) || arrojar.some(i => !i)) return terminar();
      if (datos && window.lottie) {
        escena.lottie = lottie.loadAnimation({ container: cajaBomba, renderer: "svg", loop: false, autoplay: false, animationData: JSON.parse(datos),
          rendererSettings: { preserveAspectRatio: "xMidYMid meet" } });
        await new Promise(ok => { escena.lottie.addEventListener("DOMLoaded", ok); setTimeout(ok, 800); });
        escena.lottie.goToAndStop(0, true);
      }
      if (escena && escena.activa) arrancar(correr, arrojar);
    });

    function arrancar(correr, arrojar) {
      const anim = escena.lottie;
      // Línea de tiempo (ms desde que se acabó el tiempo)
      const tCorrer = T.congelar, durCorrer = VUELTAS_CORRER * 7 / FPS_CORRER * 1000;
      const tArrojar = tCorrer + durCorrer, durArrojar = 10 / FPS_ARROJAR * 1000;
      const tSuelta = tArrojar + 7 / FPS_ARROJAR * 1000;              // empieza arrojamiento7: ya no tiene la bomba
      const tCentro = tSuelta + T.vuelo;
      const tExplota = tCentro + (anim ? T.mecha : 250);
      const tSincro = tExplota + (anim ? T.explosion : 0);             // último fotograma de la explosión
      const tNegro = tSincro + T.destruccion, tPerdiste = tNegro + T.negro, tFin = tPerdiste + T.aparicion;
      escena.tiempos = { tCorrer, tArrojar, tSuelta, tCentro, tExplota, tSincro, tNegro, tPerdiste, tFin };

      let destruccion = null, perdisteMostrado = false;
      const t0 = performance.now();

      function dibujarPlankton(img, x, y, rot = 0, alfa = 1) {
        const s = L.s;
        gF.save(); gF.globalAlpha = alfa; gF.translate(x + FOTO.w * s / 2, y + FOTO.pies * s); gF.rotate(rot);
        gF.drawImage(img, -FOTO.w * s / 2, -FOTO.pies * s, FOTO.w * s, FOTO.h * s); gF.restore();
      }

      function cuadro(ahora) {
        if (!escena || !escena.activa) return;
        const t = ahora - t0;
        gF.clearRect(0, 0, W, H);

        // ----- 1) Plankton corre desde la izquierda (correr0→6, en orden, a ritmo fijo) -----
        let px = L.xFin, img = null;
        if (t >= tCorrer && t < tArrojar) {
          const n = Math.floor((t - tCorrer) / 1000 * FPS_CORRER);
          img = correr[n % 7];
          const u = tramo(t, tCorrer, tArrojar);
          px = mezcla(L.xIni, L.xFin, u * .85 + .15 * sale(u));     // casi constante, frena un poco al llegar
        } else if (t >= tArrojar) {
          // ----- 2) toma y arroja la bomba (arrojamiento0→9); se queda en el 9 al terminar -----
          img = arrojar[Math.min(9, Math.floor((t - tArrojar) / 1000 * FPS_ARROJAR))];
        }
        if (img && !destruccion) dibujarPlankton(img, px, L.y);

        // ----- 3) la bomba sale de sus manos (desde arrojamiento7) y vuela al centro -----
        if (t >= tSuelta && t < tCentro + 50) {
          const u = tramo(t, tSuelta, tCentro), uc = mezcla(u, sale(u), .45);
          const s = L.s;
          const x0 = L.xFin + CUERPO6.cx * s, y0 = L.y + CUERPO6.cy * s;      // posición exacta en arrojamiento6
          const x2 = W / 2, y2 = H / 2, x1 = (x0 + x2) / 2, y1 = Math.min(y0, y2) - H * .16;
          const bx = (1 - uc) ** 2 * x0 + 2 * (1 - uc) * uc * x1 + uc * uc * x2;
          const by = (1 - uc) ** 2 * y0 + 2 * (1 - uc) * uc * y1 + uc * uc * y2;
          const esc = s * mezcla(1, L.escalaFinBomba / s * 1, entraSale(u));
          const rot = Math.sin(u * Math.PI) * -.35;
          const alfa = anim ? 1 - suave(tramo(u, .8, 1)) : 1;
          gF.save(); gF.globalAlpha = alfa; gF.translate(bx, by); gF.rotate(rot); gF.scale(esc, esc);
          gF.drawImage(arrojar[6], RECORTE.x, RECORTE.y, RECORTE.w, RECORTE.h, RECORTE.x - CUERPO6.cx, RECORTE.y - CUERPO6.cy, RECORTE.w, RECORTE.h);
          gF.restore();
          // al llegar se funde con el primer fotograma de la animación Lottie (misma bomba, mismo sitio)
          if (anim) cajaBomba.style.opacity = suave(tramo(u, .78, 1)).toFixed(3);
        }

        // ----- 4) Bomb Animation.lottie: mecha acelerada y explosión, avanzada desde esta línea de tiempo -----
        if (anim && t >= tCentro && t < tSincro + 400) {
          let f;
          if (t < tExplota) f = tramo(t, tCentro, tExplota) * F_EXPLOSION;
          else f = mezcla(F_EXPLOSION, F_FIN_EXPLOSION, tramo(t, tExplota, tSincro));
          anim.goToAndStop(Math.min(f, F_FIN_EXPLOSION), true);         // no se repite: se queda en el último
          cajaBomba.style.opacity = (1 - suave(tramo(t, tSincro, tSincro + 400))).toFixed(3);
        }

        // ----- 5) destrucción de la interfaz, sincronizada con el último fotograma de la explosión -----
        if (t >= tSincro && t < tPerdiste) {                           // termina al quedar en negro
          if (!destruccion) destruccion = iniciarDestruccion(px);
          animarDestruccion(destruccion, t - tSincro);
        }

        // ----- 6) oscurecimiento progresivo hasta negro -----
        negro.style.opacity = suave(tramo(t, tSincro + 700, tNegro)).toFixed(3);
        // ----- 7) en negro aparece perdiste_juego1.png y el negro se retira con un fundido -----
        if (t >= tPerdiste && !perdisteMostrado) {
          perdisteMostrado = true;
          gF.clearRect(0, 0, W, H); gX.clearRect(0, 0, W, H); cajaBomba.style.display = "none";
          restaurarInterfaz();                                         // vuelve a su sitio (queda tapada por la pantalla de derrota)
          alNegro && alNegro(); alNegro = null;
        }
        if (t >= tPerdiste) negro.style.opacity = (1 - suave(tramo(t, tPerdiste, tFin))).toFixed(3);
        if (t >= tFin) return limpiar();
        escena.raf = requestAnimationFrame(cuadro);
      }
      escena.raf = requestAnimationFrame(cuadro);

      // ---------- explosión: la interfaz sale despedida + fragmentos, fuego, humo y chispas ----------
      function iniciarDestruccion(plankX) {
        const cx = W / 2, cy = H / 2, piezas = [], fragmentos = [], humo = [], chispas = [];
        OBJETIVOS.forEach(o => {
          const el = document.querySelector(o.sel); if (!el) return;
          const r = el.getBoundingClientRect(); if (!r.width) return;
          const ex = r.left + r.width / 2, ey = r.top + r.height / 2;
          const dx = ex - cx, dy = ey - cy, d = Math.hypot(dx, dy) || 1;
          const empuje = Math.max(W, H) * azar(.35, .55);
          guardarEstilo(el);
          el.style.transition = "none"; el.style.willChange = "transform, opacity, filter"; el.style.transformOrigin = "50% 50%";
          piezas.push({ el, vx: dx / d * empuje, vy: dy / d * empuje - H * azar(.08, .2), rot: (dx >= 0 ? 1 : -1) * azar(25, 70), retraso: azar(0, 70) });
          // fragmentos: triángulos con los colores del elemento, salen desde su superficie
          const cantidad = Math.round(lim(r.width * r.height / 9000, 4, 14));
          for (let i = 0; i < cantidad; i++) {
            const fx0 = azar(r.left, r.right), fy0 = azar(r.top, r.bottom), a = Math.atan2(fy0 - cy, fx0 - cx) + azar(-.5, .5);
            const v = azar(.45, 1.1) * Math.max(W, H);
            fragmentos.push({ x: fx0, y: fy0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - H * azar(.2, .5), giro: azar(-9, 9), rot: azar(0, 6),
              tam: azar(8, 22) * (H / 900), color: o.colores[i % o.colores.length], forma: [azar(-1, 1), azar(-1, 1), azar(-1, 1), azar(-1, 1), azar(-1, 1), azar(-1, 1)] });
          }
        });
        for (let i = 0; i < 16; i++) { const a = azar(0, Math.PI * 2), v = azar(40, 200); humo.push({ x: cx + azar(-20, 20), y: cy + azar(-20, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: azar(30, 70) * (H / 900), retraso: azar(0, 250) }); }
        for (let i = 0; i < 46; i++) { const a = azar(0, Math.PI * 2), v = azar(.5, 1.3) * Math.max(W, H); chispas.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: azar(.35, .8) }); }
        return { piezas, fragmentos, humo, chispas, plankX };
      }
      function animarDestruccion(D, ms) {
        const seg = ms / 1000, cx = W / 2, cy = H / 2;
        // elementos reales de la interfaz: salen despedidos girando, caen y se desvanecen
        D.piezas.forEach(p => {
          const u = tramo(ms, p.retraso, T.destruccion);
          const x = p.vx * sale(u), y = p.vy * sale(u) + H * .55 * u * u;
          const op = 1 - suave(tramo(u, .3, .85));
          p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(p.rot * sale(u)).toFixed(1)}deg) scale(${mezcla(1, .7, u).toFixed(3)})`;
          p.el.style.opacity = op.toFixed(3);
          p.el.style.filter = `blur(${(4 * u).toFixed(2)}px) brightness(${mezcla(1.6, .7, suave(tramo(u, 0, .5))).toFixed(2)})`;
        });
        // Plankton también sale volando hacia atrás
        const up = tramo(ms, 0, 1100);
        if (up < 1) dibujarPlankton(arrojar[9], D.plankX - W * .35 * sale(up), L.y - H * .25 * sale(up) + H * .4 * up * up, -1.4 * sale(up), 1 - suave(tramo(up, .2, .9)));
        gX.clearRect(0, 0, W, H);
        // destello y onda expansiva
        const fl = tramo(ms, 0, 650);
        if (fl < 1) {
          const rad = Math.max(W, H) * mezcla(.08, .7, sale(fl));
          const gr = gX.createRadialGradient(cx, cy, 0, cx, cy, rad);
          gr.addColorStop(0, `rgba(255,250,220,${(1 - fl) * .95})`); gr.addColorStop(.35, `rgba(255,190,60,${(1 - fl) * .7})`); gr.addColorStop(1, "rgba(255,120,0,0)");
          gX.fillStyle = gr; gX.fillRect(0, 0, W, H);
          gX.strokeStyle = `rgba(255,240,200,${(1 - fl) * .8})`; gX.lineWidth = 10 * (1 - fl) + 1;
          gX.beginPath(); gX.arc(cx, cy, Math.max(W, H) * .9 * sale(fl), 0, Math.PI * 2); gX.stroke();
        }
        // humo
        D.humo.forEach(h => {
          const u = tramo(ms, h.retraso, h.retraso + 1600); if (u <= 0 || u >= 1) return;
          const s = (ms - h.retraso) / 1000, x = h.x + h.vx * s, y = h.y + h.vy * s - 30 * s * s, r = h.r * mezcla(.6, 2.4, sale(u));
          const gr = gX.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, `rgba(70,60,60,${.55 * (1 - u)})`); gr.addColorStop(1, "rgba(40,35,35,0)");
          gX.fillStyle = gr; gX.beginPath(); gX.arc(x, y, r, 0, Math.PI * 2); gX.fill();
        });
        // chispas
        gX.lineCap = "round";
        D.chispas.forEach(c => {
          const u = seg / c.vida; if (u >= 1) return;
          const x = c.x + c.vx * seg * (1 - u * .5), y = c.y + c.vy * seg * (1 - u * .5) + 200 * seg * seg;
          gX.strokeStyle = `rgba(255,${Math.round(mezcla(240, 140, u))},80,${1 - u})`; gX.lineWidth = 3 * (1 - u) + .5;
          gX.beginPath(); gX.moveTo(x, y); gX.lineTo(x - c.vx * .025, y - c.vy * .025); gX.stroke();
        });
        // fragmentos
        D.fragmentos.forEach(f => {
          const u = tramo(ms, 0, 1500); if (u >= 1) return;
          const x = f.x + f.vx * seg * (1 - u * .4), y = f.y + f.vy * seg + H * .9 * seg * seg;
          gX.save(); gX.globalAlpha = 1 - suave(tramo(u, .4, 1)); gX.translate(x, y); gX.rotate(f.rot + f.giro * seg);
          gX.fillStyle = f.color; gX.strokeStyle = "rgba(0,0,0,.45)"; gX.lineWidth = 1.5;
          const t = f.tam, k = f.forma;
          gX.beginPath(); gX.moveTo(t * (.8 + .3 * k[0]), t * .3 * k[1]); gX.lineTo(t * .4 * k[2], t * (.9 + .3 * k[3])); gX.lineTo(-t * (.9 + .3 * k[4]), t * .3 * k[5]); gX.closePath();
          gX.fill(); gX.stroke(); gX.restore();
        });
      }
    }

    function terminar() {                         // sin animación: directo a la pantalla de derrota
      alNegro && alNegro(); alNegro = null; limpiar();
    }
  }

  function guardarEstilo(el) {
    if (!escena) return;
    const s = el.style;
    escena.restaurar.push({ el, valores: { transform: s.transform, opacity: s.opacity, filter: s.filter, transition: s.transition, willChange: s.willChange, transformOrigin: s.transformOrigin } });
  }
  function restaurarInterfaz() {
    if (!escena) return;
    escena.restaurar.forEach(({ el, valores }) => Object.assign(el.style, valores));
    escena.restaurar = [];
  }
  // Detiene todo y deja la interfaz como estaba (también si se reinicia la partida a mitad)
  function limpiar() {
    if (!escena) return;
    escena.activa = false;
    cancelAnimationFrame(escena.raf);
    restaurarInterfaz();
    if (escena.lottie) escena.lottie.destroy();
    if (escena.medir) removeEventListener("resize", escena.medir);
    if (escena.capa) escena.capa.remove();
    escena = null;
  }

  window.derrotaCinematica = derrotaCinematica;
  window.cancelarDerrota = limpiar;
  window.derrotaActiva = () => !!escena;
})();
