// ===== celebracion.js =====  ANIMACIÓN DE VICTORIA DE BOMB DEFUSE
// Se ejecuta al resolver los tres módulos, ANTES de la pantalla ganaste_juego1.png:
//   lluvia de hamburguesas → una llega al centro y crece → se abre (assets/hamburguesa.lottie)
//   → sale la receta arrugada y se despliega → pausa → oscurecimiento → pantalla de victoria.
//
// Todo lo de la hamburguesa se dibuja en UN solo <canvas>. La hamburguesa de la lluvia es el primer
// fotograma de la animación Lottie, así que al empezar a abrirse es literalmente la misma imagen,
// en la misma posición y escala: no hay salto entre "imagen" y "animación".
// Si algún día agregas assets/hamburguesa.png, no hace falta tocar nada: se sigue usando el fotograma 1
// para que la transición sea perfecta.
(function () {
  "use strict";

  // ---------- CONFIGURACIÓN: duraciones en milisegundos ----------
  const T = {
    congelar: 500,        // interfaz congelada con los 3 módulos aprobados
    lluvia: 2500,         // lluvia de hamburguesas
    protagonista: 1700,   // la hamburguesa central frena, va al centro y crece
    apertura: 2500,       // se reproduce hamburguesa.lottie (ver VELOCIDAD_LOTTIE)
    papel: 2200,          // la receta sale, crece, se despliega y se desarruga
    pausa: 3000,          // todo quieto con el mensaje visible
    salida: 1500,         // oscurecimiento y aparición de ganaste_juego1.png
  };
  // hamburguesa.lottie tiene 7 fotogramas a 24 fps: dura solo 0,29 s. Al 45–60 % seguiría durando
  // medio segundo y no se apreciaría la apertura, así que se reproduce al ~12 % (≈ T.apertura).
  const VELOCIDAD_LOTTIE = 0.12;
  const CANTIDAD_LLUVIA = 26;            // hamburguesas que caen (además de la protagonista)
  const ALTO_LLUVIA = 0.13;              // alto visible de cada hamburguesa = 13 % del alto de la pantalla
  const ALTO_FINAL_ABIERTA = 0.74;       // la hamburguesa abierta ocupa el 74 % del alto de la pantalla

  // ---------- utilidades de interpolación ----------
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const tramo = (t, a, b) => lim((t - a) / (b - a));                  // 0→1 entre a y b
  const suave = u => u * u * (3 - 2 * u);                             // smoothstep
  const entraSale = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // ease-in-out cúbica
  const sale = u => 1 - Math.pow(1 - u, 3);                           // ease-out cúbica
  const mezcla = (a, b, u) => a + (b - a) * u;
  // Hermite: va de p0 (velocidad v0, en unidades por "duración") a p1 llegando con velocidad 0
  const hermite = (p0, v0, p1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * v0 + (-2 * u3 + 3 * u2) * p1; };

  // ---------- 1) Leer hamburguesa.lottie (es un .zip: manifest + JSON + imágenes) ----------
  async function bytesLottie() {
    try {
      const r = await fetch("assets/hamburguesa.lottie");
      if (!r.ok) throw new Error(r.status);
      return await r.arrayBuffer();
    } catch (e) {
      // Abierto con doble clic (file://): el navegador no deja leer archivos con fetch → copia incluida
      if (!window.HAMBURGUESA_LOTTIE_B64) throw e;
      const bin = atob(window.HAMBURGUESA_LOTTIE_B64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8.buffer;
    }
  }
  async function leerZip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), archivos = {};
    let fin = buf.byteLength - 22;
    while (fin >= 0 && dv.getUint32(fin, true) !== 0x06054b50) fin--;          // fin del directorio central
    if (fin < 0) throw new Error("hamburguesa.lottie no es un zip válido");
    let p = dv.getUint32(fin + 16, true);
    const total = dv.getUint16(fin + 10, true);
    for (let k = 0; k < total; k++) {
      const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true);
      const nLen = dv.getUint16(p + 28, true), eLen = dv.getUint16(p + 30, true), cLen = dv.getUint16(p + 32, true);
      const local = dv.getUint32(p + 42, true);
      const nombre = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nLen));
      const inicio = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      archivos[nombre] = { metodo, datos: u8.subarray(inicio, inicio + tam) };
      p += 46 + nLen + eLen + cLen;
    }
    return async nombre => {
      const a = archivos[nombre.replace(/^\/+/, "")];
      if (!a) throw new Error("falta " + nombre + " en hamburguesa.lottie");
      if (a.metodo === 0) return new Blob([a.datos]);
      return new Response(new Blob([a.datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    };
  }
  // Rectángulo visible (sin el margen transparente) de un fotograma, en coordenadas del lienzo Lottie
  function limitesVisibles(img, dx, dy) {
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { x0: x0 + dx, y0: y0 + dy, x1: x1 + dx, y1: y1 + dy, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: dx + (x0 + x1 + 1) / 2, cy: dy + (y0 + y1 + 1) / 2 };
  }
  async function cargarHamburguesa() {
    const leer = await leerZip(await bytesLottie());
    const manifest = JSON.parse(await (await leer("manifest.json")).text());
    const anim = JSON.parse(await (await leer(`animations/${manifest.animations[0].id}.json`)).text());
    const recursos = Object.fromEntries(anim.assets.map(a => [a.id, a]));
    // Capas de imagen ordenadas por el fotograma en que aparecen (ip). Se respeta su posición/escala.
    const capas = anim.layers.filter(l => l.ty === 2).sort((a, b) => a.ip - b.ip);
    const fotogramas = await Promise.all(capas.map(async l => {
      const a = recursos[l.refId];
      const blob = a.p.startsWith("data:") ? await (await fetch(a.p)).blob() : await leer((a.u || "") + a.p);
      const img = await createImageBitmap(blob);
      const ks = l.ks || {}, val = (k, d) => (k && !k.a && Array.isArray(k.k)) ? k.k : d;
      const [px, py] = val(ks.p, [0, 0]), [ax, ay] = val(ks.a, [0, 0]), [sx, sy] = val(ks.s, [100, 100]).map(v => v / 100);
      const x = px - ax * sx, y = py - ay * sy, w = a.w * sx, h = a.h * sy;
      const b = limitesVisibles(img, 0, 0), fx = w / img.width, fy = h / img.height;
      return { img, x, y, w, h, vis: { cx: x + b.cx * fx, cy: y + b.cy * fy, w: b.w * fx, h: b.h * fy } };
    }));
    return { fotogramas, duracionMs: (anim.op - anim.ip) / anim.fr * 1000 };
  }
  const cargando = cargarHamburguesa().catch(e => { console.warn("No se pudo cargar hamburguesa.lottie:", e); return null; });

  // ---------- 2) Escena ----------
  let escena = null;    // solo puede haber una celebración a la vez

  function crearEscena() {
    const capa = document.createElement("div");
    capa.id = "celebracion";
    capa.innerHTML = `
      <canvas id="celebracionLienzo"></canvas>
      <div id="celebracionVelo"></div>
      <div id="recetaEnvoltura">
        <div id="recetaPapel">
          <h2 id="recetaTitulo">RECETA</h2>
          <p id="recetaTexto">Has ganado la receta de la Cangreburguer.</p>
        </div>
      </div>
      <div id="celebracionOscuro"></div>
      <svg width="0" height="0" aria-hidden="true" style="position:absolute">
        <filter id="arrugaPapel" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="11" result="ruido"/>
          <feDisplacementMap id="arrugaMapa" in="SourceGraphic" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </svg>`;
    document.body.appendChild(capa);
    return capa;
  }

  // Borde irregular del papel: polígono con pequeñas mellas; "amp" controla cuánto se nota
  const MELLAS = Array.from({ length: 44 }, (_, i) => ({ i, r: Math.random() * 2 - 1 }));
  function bordePapel(amp) {
    const pts = MELLAS.map(({ i, r }) => {
      const lado = Math.floor(i / 11), t = (i % 11) / 11, m = r * amp;
      if (lado === 0) return [t * 100, m];                // arriba
      if (lado === 1) return [100 - m, t * 100];          // derecha
      if (lado === 2) return [100 - t * 100, 100 - m];    // abajo
      return [m, 100 - t * 100];                          // izquierda
    });
    return "polygon(" + pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",") + ")";
  }

  function celebrarVictoria(alTerminar) {
    if (escena) return;                                    // nunca dos celebraciones
    escena = { activa: true, raf: 0, alTerminar };
    const capa = crearEscena();
    escena.capa = capa;
    const lienzo = capa.querySelector("#celebracionLienzo"), g = lienzo.getContext("2d");
    const velo = capa.querySelector("#celebracionVelo"), oscuro = capa.querySelector("#celebracionOscuro");
    const envoltura = capa.querySelector("#recetaEnvoltura"), papel = capa.querySelector("#recetaPapel");
    const titulo = capa.querySelector("#recetaTitulo"), texto = capa.querySelector("#recetaTexto");
    const mapa = capa.querySelector("#arrugaMapa");

    let W = 0, H = 0;
    function medir() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = "high";
    }
    medir(); addEventListener("resize", medir);
    escena.medir = medir;

    // Espera a que la hamburguesa esté lista (normalmente ya lo está: se carga al abrir la página)
    const limite = new Promise(r => setTimeout(() => r(null), 1500));
    Promise.race([cargando, limite]).then(datos => {
      if (!escena || !escena.activa) return;
      if (!datos) return terminarEscena(true);            // sin hamburguesa: directo a la pantalla de victoria
      arrancar(datos);
    });

    function arrancar({ fotogramas }) {
      const f1 = fotogramas[0].vis, fN = fotogramas[fotogramas.length - 1].vis;
      // Escalas (px de pantalla por px del lienzo Lottie), calculadas con el área VISIBLE de cada fotograma
      const kLluvia = () => H * ALTO_LLUVIA / f1.h;
      const kFinal = () => Math.min(H * ALTO_FINAL_ABIERTA / fN.h, W * 0.8 / fN.w);

      // Dibuja el fotograma i con su punto visible (ancx, ancy) del lienzo Lottie en (x, y) de la pantalla
      function dibujar(i, x, y, k, rot = 0, alfa = 1, ancx = f1.cx, ancy = f1.cy) {
        const fr = fotogramas[i];
        g.save(); g.globalAlpha = alfa; g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, k);
        g.drawImage(fr.img, fr.x - ancx, fr.y - ancy, fr.w, fr.h);
        g.restore();
      }

      // Lluvia: posiciones repartidas por columnas barajadas (nada de cuadrícula) y tiempos escalonados
      const columnas = Array.from({ length: CANTIDAD_LLUVIA }, (_, i) => i).sort(() => Math.random() - .5);
      const lluvia = columnas.map((col, n) => ({
        nace: n / CANTIDAD_LLUVIA * (T.lluvia - 500) + Math.random() * 180,     // aparecen poco a poco
        xr: (col + .2 + Math.random() * .6) / CANTIDAD_LLUVIA,                  // posición horizontal (0–1)
        tam: .8 + Math.random() * .45,                                          // un poco más grandes o chicas
        cruce: 1500 + Math.random() * 1100,                                     // ms en cruzar la pantalla
        rot: (Math.random() - .5) * .5, giro: (Math.random() - .5) * .9,        // rad y rad/s
      })).filter(h => Math.abs(h.xr - .5) > .06);                               // el centro es de la protagonista
      // Protagonista: cae por el centro y a los 2,5 s va por el 36 % del alto de la pantalla
      const prota = { nace: 650, xr: .5 + (Math.random() - .5) * .04, tam: 1.08, rot: -.12, giro: .1 };

      const t0 = performance.now();
      const fases = {}; let acc = 0;
      for (const [k, d] of Object.entries(T)) { fases[k] = [acc, acc + d]; acc += d; }
      escena.fases = fases;
      let estadoProta = null;                              // posición de la protagonista al terminar la lluvia
      let victoriaMostrada = false;

      function posLluvia(h, t) {                           // posición de una hamburguesa que cae, en el instante t
        const kk = kLluvia() * h.tam, alto = f1.h * kk, viaje = H + alto;
        const dt = (t - h.nace) / 1000, vy = viaje / (h.cruce / 1000);
        return { x: h.xr * W, y: -alto / 2 + vy * dt, k: kk, rot: h.rot + h.giro * dt, vy, alto };
      }
      function posProta(t) {
        const kk = kLluvia() * prota.tam, alto = f1.h * kk;
        const dur = (fases.lluvia[1] - fases.lluvia[0] - prota.nace) / 1000;
        const vy = (H * .36 + alto / 2) / dur, dt = (t - prota.nace) / 1000;
        return { x: prota.xr * W, y: -alto / 2 + vy * dt, k: kk, rot: prota.rot + prota.giro * dt, vy };
      }

      function cuadro(ahora) {
        if (!escena || !escena.activa) return;
        const t = ahora - t0;
        g.clearRect(0, 0, W, H);
        const [l0, l1] = fases.lluvia, [p0, p1] = fases.protagonista, [a0, a1] = fases.apertura;
        const [r0, r1] = fases.papel, [s0, s1] = fases.salida;

        // ----- lluvia (sigue cayendo mientras las demás se desvanecen) -----
        if (t >= l0 && t < p0 + 1300) {
          const tl = t - l0;
          const desvanecer = 1 - suave(tramo(t, p0, p0 + 1100));
          lluvia.forEach(h => {
            if (tl < h.nace) return;
            const p = posLluvia(h, tl);
            if (p.y - p.alto > H) return;
            const entrada = suave(tramo(tl, h.nace, h.nace + 250));           // aparece suave arriba
            dibujar(0, p.x, p.y, p.k, p.rot, entrada * desvanecer);
          });
        }
        // velo suave para que la protagonista destaque
        velo.style.opacity = (.8 * suave(tramo(t, p0, p0 + 900))).toFixed(3);

        // ----- protagonista: cae, frena, va al centro y crece (misma imagen, escala y posición continuas) -----
        if (t >= l0 + prota.nace && t < a0) {
          if (t < p0) {
            const p = posProta(t - l0);
            dibujar(0, p.x, p.y, p.k, p.rot);
          } else {
            if (!estadoProta) estadoProta = posProta(p0 - l0);
            const e = estadoProta, dur = T.protagonista / 1000;
            const um = tramo(t, p0, p0 + T.protagonista * .6);                // desplazamiento al centro
            const us = entraSale(tramo(t, p0 + T.protagonista * .3, p1));     // crecimiento
            const x = hermite(e.x, 0, W / 2, suave(um));
            const y = hermite(e.y, e.vy * dur * .6, H / 2, um);               // conserva su velocidad y frena
            const rot = mezcla(e.rot, 0, sale(um));
            dibujar(0, x, y, mezcla(e.k, kFinal(), us), rot);
          }
        }

        // ----- apertura: se reproducen los fotogramas de hamburguesa.lottie, más lento -----
        if (t >= a0) {
          const n = fotogramas.length;
          const u = entraSale(tramo(t, a0, a1));
          const pos = u * (n - 1), i = Math.min(n - 1, Math.floor(pos));
          const frac = suave(tramo(pos - i, .55, 1));                           // fundido corto entre fotogramas
          // el punto de anclaje pasa del centro de la hamburguesa cerrada al de la abierta (queda centrada)
          const ancx = mezcla(f1.cx, fN.cx, u), ancy = mezcla(f1.cy, fN.cy, u);
          const k = kFinal();
          dibujar(i, W / 2, H / 2, k, 0, 1, ancx, ancy);
          if (frac > 0 && i < n - 1) dibujar(i + 1, W / 2, H / 2, k, 0, frac, ancx, ancy);
          // al terminar queda congelada en el último fotograma (no se reinicia ni desaparece)
        }

        // ----- receta: sale de dentro de la hamburguesa, crece, se despliega y se desarruga -----
        if (t >= r0) {
          const u = tramo(t, r0, r1);
          const sube = sale(tramo(u, 0, .4));                 // sale hacia el frente
          const abre = entraSale(tramo(u, .3, 1));            // se despliega
          const esc = mezcla(.07, .3, sube) + (1 - .3) * abre;
          const sx = mezcla(.35, 1, entraSale(tramo(u, .3, .8)));   // primero se abre a lo alto, luego a lo ancho
          const sy = mezcla(.6, 1, entraSale(tramo(u, .45, 1)));
          const rot = mezcla(-28, -1.5, sale(u)) + Math.sin(u * Math.PI * 2) * 6 * (1 - u);
          const dy = mezcla(H * .03, 0, sube);
          envoltura.style.opacity = suave(tramo(u, 0, .12)).toFixed(3);
          envoltura.style.transform = `translate(-50%, -50%) translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${(esc * sx).toFixed(4)}, ${(esc * sy).toFixed(4)})`;
          const arruga = 1 - entraSale(tramo(u, .35, 1));     // 1 = muy arrugado, 0 = liso
          mapa.setAttribute("scale", (34 * arruga).toFixed(1));
          papel.style.setProperty("--arrugas", (.15 + .85 * arruga).toFixed(3));
          papel.style.clipPath = bordePapel(1.2 + 7 * arruga);
          // el texto entra cuando el papel ya está abierto
          const ut = sale(tramo(t, r1 - 250, r1 + 700));
          titulo.style.opacity = ut.toFixed(3); titulo.style.transform = `translateY(${((1 - ut) * 14).toFixed(1)}px) scale(${mezcla(.85, 1, ut).toFixed(3)})`;
          const um = sale(tramo(t, r1 + 250, r1 + 1100));
          texto.style.opacity = um.toFixed(3); texto.style.transform = `translateY(${((1 - um) * 10).toFixed(1)}px)`;
        }

        // ----- salida: se oscurece y aparece la pantalla de victoria -----
        if (t >= s0) {
          oscuro.style.opacity = (.72 * suave(tramo(t, s0, s0 + 750))).toFixed(3);
          if (!victoriaMostrada && t >= s0 + 600) { victoriaMostrada = true; mostrarVictoriaDebajo(); }
          capa.style.opacity = (1 - suave(tramo(t, s0 + 650, s1))).toFixed(3);
          if (t >= s1) return terminarEscena(false);
        }
        escena.raf = requestAnimationFrame(cuadro);
      }
      escena.raf = requestAnimationFrame(cuadro);
    }

    // La pantalla de victoria aparece debajo de la escena (oscurecida) y se aclara mientras la escena se retira
    function mostrarVictoriaDebajo() {
      escena.alTerminar && escena.alTerminar();
      escena.alTerminar = null;
      const img = document.querySelector("#pantallaVictoria img");
      if (img) {
        img.style.transition = "none"; img.style.filter = "brightness(.3)";
        void img.offsetWidth;
        img.style.transition = `filter ${T.salida - 500}ms ease-out`; img.style.filter = "brightness(1)";
      }
    }
    function terminarEscena(sinAnimacion) {
      if (!escena) return;
      if (sinAnimacion || escena.alTerminar) mostrarVictoriaDebajo();
      limpiar();
    }
  }

  // Quita la escena y detiene todo (también se usa si se reinicia la partida)
  function limpiar() {
    if (!escena) return;
    escena.activa = false;
    cancelAnimationFrame(escena.raf);
    if (escena.medir) removeEventListener("resize", escena.medir);
    if (escena.capa) escena.capa.remove();
    escena = null;
  }

  window.celebrarVictoria = celebrarVictoria;
  window.cancelarCelebracion = limpiar;
  window.celebracionActiva = () => !!escena;
})();
