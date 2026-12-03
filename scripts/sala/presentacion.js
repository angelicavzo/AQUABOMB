// ===== presentacion.js =====  PODIO CON SUSPENSO PARA PROYECTAR EN EL SALÓN (admin.html)
// El profe pulsa "Presentar podio": se abre en pantalla completa y, con cada clic (o la barra espaciadora),
// se revela un puesto: primero el 3.º, luego el 2.º y al final el 1.º. Antes de cada revelación suena un
// redoble y pasan los personajes de quienes faltan, cada vez más lento, hasta parar en el ganador del puesto.
// Al final se puede ver la tabla completa. Los datos se toman al abrir (no cambian durante la función).
const Presentacion = (function () {
  const escapar = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMBRE_PUESTO = { 1: "PRIMER", 2: "SEGUNDO", 3: "TERCER" };
  const DURACION_SUSPENSO = { 3: 3000, 2: 4000, 1: 6000 };   // milisegundos de redoble antes de revelar
  let raiz = null, ranking = [], pasos = [], paso = 0, ocupado = false, audio = null;

  // ---------- sonidos (Web Audio, sin archivos) ----------
  function contexto() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } }
    if (audio && audio.state === "suspended") audio.resume();
    return audio;
  }
  function ruido(ctx, cuando, duracion, volumen, frecuencia) {
    const n = Math.floor(ctx.sampleRate * duracion), buffer = ctx.createBuffer(1, n, ctx.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const fuente = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
    fuente.buffer = buffer; filtro.type = "bandpass"; filtro.frequency.value = frecuencia; filtro.Q.value = 0.8;
    g.gain.value = volumen;
    fuente.connect(filtro).connect(g).connect(ctx.destination);
    fuente.start(cuando);
  }
  // Redoble de tambor: golpes cada vez más seguidos y más fuertes; termina con un platillo
  function redoble(ms) {
    const ctx = contexto(); if (!ctx) return;
    const t0 = ctx.currentTime, total = ms / 1000;
    for (let t = 0; t < total; ) {
      const avance = t / total;
      ruido(ctx, t0 + t, 0.06, 0.25 + 0.55 * avance, 900);
      t += 0.075 - 0.04 * avance;
    }
    ruido(ctx, t0 + total, 1.4, 0.7, 6000);     // platillo
  }
  // Fanfarria (do-mi-sol-do); la del primer puesto es más larga
  function fanfarria(larga) {
    const ctx = contexto(); if (!ctx) return;
    const notas = larga ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784, 1047];
    const t0 = ctx.currentTime + 0.05;
    notas.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.14, dura = i === notas.length - 1 ? 0.9 : 0.16;
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.05);
    });
  }

  // ---------- armado de la pantalla ----------
  function crear() {
    raiz = document.createElement("div");
    raiz.id = "presentacion";
    raiz.innerHTML = `
      <div class="luces"></div>
      <header class="presTitulo"><small>Resultados</small><h1 id="presGrupo"></h1></header>
      <p id="presAnuncio" class="presAnuncio"></p>
      <div class="presEscenario">
        ${[2, 1, 3].map(n => `
          <div class="presColumna puesto${n}" data-puesto="${n}">
            <div class="presFicha">
              <div class="presFoto"><img alt=""><span class="interrogacion">?</span></div>
              <b class="presNombre"></b>
              <small class="presDatos"></small>
            </div>
            <div class="presBloque">${n}</div>
          </div>`).join("")}
      </div>
      <div id="presTabla" class="presTabla oculto"></div>
      <div class="presBotones">
        <button id="presSalir" class="secundario">✕ Salir</button>
        <button id="presSiguiente">Empezar ▶</button>
      </div>
      <div id="presConfeti" class="presConfeti"></div>`;
    document.body.appendChild(raiz);
    raiz.querySelector("#presSiguiente").onclick = siguiente;
    raiz.querySelector("#presSalir").onclick = cerrar;
    document.addEventListener("keydown", teclado);
  }
  function teclado(e) {
    if (!raiz || raiz.classList.contains("oculto")) return;
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); siguiente(); }
    if (e.key === "Escape") cerrar();
  }
  const $p = sel => raiz.querySelector(sel);
  const columna = n => raiz.querySelector(`.presColumna[data-puesto="${n}"]`);

  // ---------- abrir / cerrar ----------
  function abrir(grupo, lista) {
    if (!raiz) crear();
    ranking = lista.slice();
    pasos = [3, 2, 1].filter(n => ranking[n - 1]);     // con 2 jugadores no hay 3.º
    paso = 0; ocupado = false;
    $p("#presGrupo").textContent = grupo || "Sala";
    $p("#presAnuncio").textContent = `${ranking.length} jugador${ranking.length === 1 ? "" : "es"} · ¿Quién quedó en el podio?`;
    $p("#presTabla").classList.add("oculto"); $p("#presConfeti").innerHTML = "";
    [1, 2, 3].forEach(n => {
      const c = columna(n);
      c.className = `presColumna puesto${n}` + (ranking[n - 1] ? "" : " vacia");
      c.querySelector(".presNombre").textContent = ""; c.querySelector(".presDatos").textContent = "";
      c.querySelector("img").removeAttribute("src");
    });
    $p("#presSiguiente").textContent = "Empezar ▶"; $p("#presSiguiente").disabled = false;
    raiz.classList.remove("oculto");
    document.body.classList.add("presentando");
    const pantalla = document.documentElement;
    if (pantalla.requestFullscreen && !document.fullscreenElement) pantalla.requestFullscreen().catch(() => {});
    contexto();
  }
  function cerrar() {
    if (!raiz) return;
    raiz.classList.add("oculto");
    document.body.classList.remove("presentando");
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }

  // ---------- la función ----------
  function siguiente() {
    if (ocupado) return;
    if (paso < pasos.length) return revelar(pasos[paso++]);
    if ($p("#presTabla").classList.contains("oculto")) return mostrarTabla();
    cerrar();
  }

  function revelar(n) {
    ocupado = true;
    const boton = $p("#presSiguiente"); boton.disabled = true;
    const c = columna(n), j = ranking[n - 1];
    const reveladas = pasos.slice(0, paso - 1);                    // puestos que ya se mostraron
    const candidatos = ranking.filter((x, i) => !reveladas.includes(i + 1));   // en la ruleta solo pasan los que faltan
    $p("#presAnuncio").innerHTML = `Y el <b>${NOMBRE_PUESTO[n]} PUESTO</b> es para<span class="puntos"></span>`;
    c.classList.add("suspenso");
    const duracion = DURACION_SUSPENSO[n];
    redoble(duracion);
    // Ruleta: los personajes pasan cada vez más lento
    const img = c.querySelector("img"), nombre = c.querySelector(".presNombre");
    const inicio = performance.now(); let k = Math.floor(Math.random() * candidatos.length);
    (function girar() {
      const avance = (performance.now() - inicio) / duracion;
      if (avance >= 1) return mostrarGanador(n, c, j);
      const x = candidatos[k++ % candidatos.length], p = buscarPersonaje(x.personaje);
      img.src = p.imagen; nombre.textContent = x.nombre;
      setTimeout(girar, 70 + 380 * avance * avance);
    })();
  }

  function mostrarGanador(n, c, j) {
    const p = buscarPersonaje(j.personaje);
    c.querySelector("img").src = p.imagen;
    c.querySelector(".presNombre").textContent = j.nombre;
    c.querySelector(".presDatos").textContent = `${j.modulos || 0}/3 módulos · ${formatoTiempo(j.tiempoFinal)}`;
    c.classList.remove("suspenso"); c.classList.add("revelada");
    $p("#presAnuncio").innerHTML = n === 1
      ? `🏆 ¡<b>${escapar(j.nombre)}</b> gana!`
      : `¡<b>${escapar(j.nombre)}</b> queda en el ${NOMBRE_PUESTO[n].toLowerCase()} puesto!`;
    fanfarria(n === 1);
    confeti(n === 1 ? 140 : 40);
    setTimeout(() => {
      ocupado = false;
      const boton = $p("#presSiguiente"); boton.disabled = false;
      boton.textContent = paso < pasos.length ? `Revelar el ${NOMBRE_PUESTO[pasos[paso]].toLowerCase()} puesto ▶` : "Ver tabla completa ▶";
    }, n === 1 ? 1800 : 900);
  }

  function mostrarTabla() {
    $p("#presTabla").innerHTML = `
      <table class="tablaRanking">
        <thead><tr><th>#</th><th>Jugador</th><th>Módulos</th><th>Errores</th><th>Pistas</th><th>Tiempo final</th></tr></thead>
        <tbody>${ranking.map((j, i) => {
          const p = buscarPersonaje(j.personaje);
          return `<tr><td>${i + 1}</td><td class="celdaJugador"><img class="iconoPersonaje" src="${p.imagen}" alt=""><span class="nombreJugador">${escapar(j.nombre)}</span></td>
            <td>${j.modulos || 0}/3</td><td>${j.errores || 0}</td><td>${j.pistas || 0}</td>
            <td><b>${j.estado === "termino" ? formatoTiempo(j.tiempoFinal) : "no terminó"}</b></td></tr>`;
        }).join("")}</tbody>
      </table>`;
    $p("#presTabla").classList.remove("oculto");
    $p("#presAnuncio").textContent = "¡Gracias por jugar!";
    $p("#presSiguiente").textContent = "Cerrar";
  }

  // Confeti de colores marinos que cae desde arriba
  function confeti(cuantos) {
    const caja = $p("#presConfeti"), colores = ["#ffe066", "#ff8fab", "#7fd8ff", "#8be28b", "#ffffff", "#ffb347"];
    for (let i = 0; i < cuantos; i++) {
      const d = document.createElement("i");
      d.style.left = Math.random() * 100 + "%";
      d.style.background = colores[i % colores.length];
      d.style.animationDuration = 2.2 + Math.random() * 2.2 + "s";
      d.style.animationDelay = Math.random() * 0.6 + "s";
      d.style.setProperty("--giro", (Math.random() * 720 - 360) + "deg");
      caja.appendChild(d);
      setTimeout(() => d.remove(), 5500);
    }
  }

  return { abrir, cerrar };
})();
