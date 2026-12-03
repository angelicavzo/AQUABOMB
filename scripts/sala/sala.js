// ===== sala.js =====  MODO SALA PARA EL JUGADOR (elegir modo, entrar, sala de espera, progreso y resultado)
// Se carga DESPUÉS de juego.js y extras.js. No cambia el modo solo: solo agrega pantallas y "envuelve"
// mostrarResultado para que en modo sala se vea el ranking en vez de las pantallas de victoria/derrota.
(function () {
  const $ = id => document.getElementById(id);
  const CLAVE_SESION = "aquabomb_sala";      // { codigo, id } para reconectarse si se recarga la página
  const CLAVE_PERFIL = "aquabomb_perfil";    // { nombre, personaje } para no escribirlos de nuevo
  const CLAVE_MEJOR = "aquabomb_mejor";      // mejor marca en modo solo
  const NOMBRE_LENGUAJE = { python: "Python", c: "C" };
  const escapar = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const guardar = (clave, valor) => { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* modo privado */ } };
  const cargar = clave => { try { return JSON.parse(localStorage.getItem(clave)); } catch (e) { return null; } };
  const borrar = clave => { try { localStorage.removeItem(clave); } catch (e) { /* nada */ } };

  // Sesión de sala actual. fase: "espera" | "jugando" | "resultado"
  let sesion = null;
  const PANTALLAS = ["quienEres", "modoJuego", "entrarSala", "salaEspera", "resultadoSala"];
  function mostrar(id) { PANTALLAS.forEach(p => $(p).classList.toggle("oculto", p !== id)); }
  function avisar(texto, tipo = "error") { $("avisoSala").textContent = texto; $("avisoSala").dataset.tipo = tipo; $("avisoSala").classList.toggle("oculto", !texto); }

  // ---------- 0. ¿Quién eres? (aparece después del PLAY): invitado o profe ----------
  // El panel del profe es admin.html, en el mismo sitio. Que cualquiera vea el botón no es un problema:
  // sin una cuenta de la lista admins/ no puede hacer nada (lo impiden las reglas de la base de datos).
  $("btnInvitado").onclick = () => mostrarModo();
  $("btnProfe").onclick = () => { location.href = "admin.html"; };
  $("btnVolverQuien").onclick = () => mostrar("quienEres");

  // ---------- 1. Elegir modo (solo o sala) ----------
  function mostrarModo(aviso = "", tipo = "error") {
    const mejor = cargar(CLAVE_MEJOR);
    $("mejorMarca").textContent = mejor
      ? `Tu mejor marca jugando solo: ${mejor.modulos}/3 módulos · tiempo final ${formatoTiempo(mejor.tiempoFinal)}`
      : "";
    avisar(aviso, tipo);
    mostrar("modoJuego");
  }
  const btnPlay = $("btnPlaySplash");
  if (btnPlay) btnPlay.addEventListener("click", () => { if (!sesion) mostrar("quienEres"); });

  $("btnJugarSolo").onclick = () => mostrar(null);     // debajo queda "Elige tu lenguaje", como siempre
  $("btnEntrarSala").onclick = () => {
    if (!Conexion.iniciar()) return avisar("El modo sala no está disponible: revisa la conexión a internet (o falta configurar Firebase). Puedes jugar solo.");
    const perfil = cargar(CLAVE_PERFIL) || {};
    $("nombreJugador").value = perfil.nombre || "";
    $("codigoSala").value = (cargar(CLAVE_SESION) || {}).codigo || "";   // si no pudo reconectarse, ya viene escrito
    pintarPersonajes(perfil.personaje);
    mensaje("");
    mostrar("entrarSala");
    $("codigoSala").focus();
  };
  $("btnVolverModo").onclick = () => mostrarModo();

  // ---------- 2. Entrar a una sala ----------
  function pintarPersonajes(elegido) {
    if (!PERSONAJES.some(p => p.id === elegido)) elegido = PERSONAJES[0].id;
    $("listaPersonajes").innerHTML = PERSONAJES.map(p => `
      <label class="personaje" title="${escapar(p.nombre)}">
        <input type="radio" name="personaje" value="${p.id}" ${p.id === elegido ? "checked" : ""}>
        <img src="${p.imagen}" alt=""><span>${escapar(p.nombre)}</span>
      </label>`).join("");
  }
  function mensaje(texto, tipo = "error") { $("mensajeSala").textContent = texto; $("mensajeSala").dataset.tipo = tipo; }
  $("codigoSala").addEventListener("input", e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5); });

  $("formSala").addEventListener("submit", async e => {
    e.preventDefault();
    const codigo = $("codigoSala").value.trim().toUpperCase();
    const nombre = $("nombreJugador").value.trim().replace(/\s+/g, " ").slice(0, 20);
    const personaje = (document.querySelector('input[name="personaje"]:checked') || {}).value || PERSONAJES[0].id;
    if (!/^[A-Z]{5}$/.test(codigo)) return mensaje("El código de la sala tiene 5 letras.");
    if (!nombre) return mensaje("Escribe tu nombre.");
    guardar(CLAVE_PERFIL, { nombre, personaje });
    $("btnUnirse").disabled = true; mensaje("Conectando…", "info");
    try {
      const uid = await Conexion.entrarAnonimo();
      const sala = await Conexion.leerSala(codigo);
      const yaEstoy = sala && sala.jugadores && sala.jugadores[uid];
      if (!sala) return mensaje("No existe una sala con ese código. Revisa las letras.");
      if (sala.expulsados && sala.expulsados[uid]) return mensaje("No puedes volver a entrar a esta sala.");
      if (sala.estado === "cerrada") return mensaje("Esa sala ya está cerrada.");
      if (sala.estado !== "espera" && !yaEstoy) return mensaje("Esa sala ya empezó: ya no se puede entrar.");
      if (!yaEstoy) await Conexion.unirseSala(codigo, uid, nombre, personaje);
      else await Conexion.actualizarJugador(codigo, uid, { nombre, personaje }).catch(() => {});
      guardar(CLAVE_SESION, { codigo, id: uid });
      abrirSesion(codigo, uid);
    } catch (err) {
      console.warn(err);
      mensaje("No se pudo conectar con la sala. Revisa tu internet e intenta de nuevo.");
    } finally {
      $("btnUnirse").disabled = false;
    }
  });

  // ---------- 3. Sesión: escuchar la sala y reaccionar ----------
  function abrirSesion(codigo, uid) {
    cerrarSesion();
    sesion = { codigo, uid, fase: "espera", sala: null, dejar: null, modulosEnviados: 0, empezo: null, inicioModulo: null };
    sesion.dejar = Conexion.escucharSala(codigo, sala => alCambiarSala(sala));
  }
  function cerrarSesion() {
    if (sesion && sesion.dejar) sesion.dejar();
    sesion = null;
    document.body.classList.remove("modoSala");
  }
  // Sale de la sala y vuelve a elegir modo (con un aviso opcional)
  function abandonar(aviso) {
    const enPartida = estado.fase === FASE.EN_JUEGO;
    cerrarSesion(); borrar(CLAVE_SESION);
    if (enPartida) { detenerReloj(); cambiarFase(FASE.INICIO); $("inicio").classList.remove("oculto"); }
    mostrarModo(aviso);
  }

  function alCambiarSala(sala) {
    if (!sesion) return;
    sesion.sala = sala;
    if (!sala) return abandonar("La sala ya no existe.");
    const yo = sala.jugadores && sala.jugadores[sesion.uid];
    if (!yo) {
      if (sesion.fase === "resultado") return pintarResultado();
      return abandonar(sala.expulsados && sala.expulsados[sesion.uid] ? "El profe te sacó de la sala." : "Ya no estás en la sala.");
    }
    if (typeof yo.empezo === "number") sesion.empezo = yo.empezo;
    if (typeof yo.inicioModulo === "number") sesion.inicioModulo = yo.inicioModulo;

    if (sesion.fase === "resultado") return pintarResultado();
    if (sesion.fase === "jugando") return;                  // la partida sigue; nada que hacer
    // fase "espera" (recién entra o se reconecta)
    if (yo.estado === "termino") return mostrarResultadoSala();
    if (sala.estado === "cerrada") return abandonar("La sala se cerró.");
    if (sala.estado === "jugando") return arrancarPartida(sala, yo);
    pintarEspera(sala);
  }

  function filaJugador(j, extra = "") {
    const p = buscarPersonaje(j.personaje);
    return `<img class="iconoPersonaje" src="${p.imagen}" alt="${escapar(p.nombre)}" title="${escapar(p.nombre)}"><span class="nombreJugador">${escapar(j.nombre)}</span>${extra}`;
  }
  function pintarEspera(sala) {
    $("esperaGrupo").textContent = sala.grupo || "Sala";
    $("esperaCodigo").textContent = sesion.codigo;
    $("esperaLenguaje").textContent = NOMBRE_LENGUAJE[sala.lenguaje] || sala.lenguaje;
    const jugadores = Object.entries(sala.jugadores || {}).sort((a, b) => (a[1].unido || 0) - (b[1].unido || 0));
    $("esperaCuantos").textContent = jugadores.length;
    $("esperaJugadores").innerHTML = jugadores.map(([id, j]) =>
      `<li class="${id === sesion.uid ? "yo" : ""}">${filaJugador(j, id === sesion.uid ? ' <em>(tú)</em>' : "")}</li>`).join("");
    pintarSelectorEspera((sala.jugadores[sesion.uid] || {}).personaje);
    mostrar("salaEspera");
  }
  // Selector de personaje en la sala de espera: se puede cambiar hasta que el profe inicie
  function pintarSelectorEspera(elegido) {
    const caja = $("esperaPersonajes");
    if (!caja.children.length) {
      caja.innerHTML = PERSONAJES.map(p => `
        <label class="personaje" title="${escapar(p.nombre)}">
          <input type="radio" name="personajeEspera" value="${p.id}">
          <img src="${p.imagen}" alt=""><span>${escapar(p.nombre)}</span>
        </label>`).join("");
      caja.addEventListener("change", e => cambiarPersonaje(e.target.value));
    }
    caja.querySelectorAll("input").forEach(i => { i.checked = i.value === elegido; });
  }
  async function cambiarPersonaje(personaje) {
    if (!sesion || sesion.fase !== "espera" || !PERSONAJES.some(p => p.id === personaje)) return;
    guardar(CLAVE_PERFIL, { ...(cargar(CLAVE_PERFIL) || {}), personaje });
    try { await Conexion.actualizarJugador(sesion.codigo, sesion.uid, { personaje }); }
    catch (e) { console.warn("No se pudo cambiar el personaje:", e); }
  }
  $("btnSalirSala").onclick = async () => {
    if (!sesion) return mostrarModo();
    const { codigo, uid } = sesion;
    abandonar("");
    try { await Conexion.salirDeSala(codigo, uid); } catch (e) { console.warn(e); }
  };

  // ---------- 4. La partida ----------
  function segundosDesde(marca) { return Math.floor((Conexion.ahora() - marca) / 1000); }
  function arrancarPartida(sala, yo) {
    sesion.fase = "jugando";
    mostrar(null);
    document.body.classList.add("modoSala");                // oculta JUEGO y ✕ (ver sala.css)
    $("pantallaInicio") && $("pantallaInicio").classList.add("splashOculto");
    let reanudar = null;
    if (yo.estado === "jugando" && typeof yo.empezo === "number") {
      // Se reconectó: sigue donde iba, con el tiempo que realmente le queda
      const inicioModulo = typeof yo.inicioModulo === "number" ? yo.inicioModulo : yo.empezo;
      reanudar = {
        modulos: Math.min(3, yo.modulos || 0), errores: yo.errores || 0, pistas: yo.pistas || 0,
        tTotal: Math.max(1, TIEMPO_TOTAL_SEGUNDOS - segundosDesde(yo.empezo)),
        tModulo: Math.max(1, TIEMPO_MODULO_SEGUNDOS - segundosDesde(inicioModulo)),
      };
      sesion.modulosEnviados = reanudar.modulos;
    } else {
      sesion.empezo = sesion.inicioModulo = Conexion.ahora();
      const marca = Conexion.MARCA_SERVIDOR();
      Conexion.actualizarJugador(sesion.codigo, sesion.uid, { estado: "jugando", empezo: marca, inicioModulo: marca }).catch(e => console.warn(e));
    }
    iniciar(sala.lenguaje, sala.semilla, reanudar);
    const musica = $("musicaFondo"); if (musica) musica.play().catch(() => {});
    if (reanudar) {
      alix("Volviste a la partida. Sigue donde ibas: el tiempo siguió corriendo.", "concentrada");
      if (estado.partida.every(p => p.resuelto)) terminar(true);
    }
  }

  // juego.js llama a esto (avisarSala) al resolver un módulo, en cada error y pista, y al terminar
  window.enviarProgresoSala = function (m, final) {
    if (!sesion) return;
    const cambios = { ...m, tiempoFinal: calcularTiempoFinal(m), estado: final ? "termino" : "jugando" };
    if (m.modulos > sesion.modulosEnviados) {                 // empieza un módulo nuevo: su reloj arranca ya
      sesion.modulosEnviados = m.modulos;
      sesion.inicioModulo = Conexion.ahora();
      cambios.inicioModulo = Conexion.MARCA_SERVIDOR();
    }
    if (final) cambios.terminoEn = Conexion.MARCA_SERVIDOR();
    Conexion.actualizarJugador(sesion.codigo, sesion.uid, cambios).catch(e => console.warn("No se pudo enviar el progreso:", e));
  };

  // Si la pestaña estuvo en segundo plano, el navegador frena los relojes: se corrigen con la hora real
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !sesion || sesion.fase !== "jugando" || estado.fase !== FASE.EN_JUEGO || !sesion.empezo) return;
    estado.tTotal = Math.min(estado.tTotal, TIEMPO_TOTAL_SEGUNDOS - segundosDesde(sesion.empezo));
    estado.tModulo = Math.min(estado.tModulo, TIEMPO_MODULO_SEGUNDOS - segundosDesde(sesion.inicioModulo || sesion.empezo));
    if (estado.tModulo <= 0 || estado.tTotal <= 0) return terminar(false);
    renderRelojes();
  });

  // ---------- 5. Resultado de la sala ----------
  // Después de la celebración o la derrota, juego.js llama a mostrarResultado: en modo sala se ve el ranking
  const mostrarResultadoOriginal = window.mostrarResultado;
  window.mostrarResultado = function (id) {
    if (sesion && sesion.fase === "jugando") return mostrarResultadoSala();
    if (estado.semilla === null) guardarMejorMarca();
    return mostrarResultadoOriginal(id);
  };
  function guardarMejorMarca() {
    const m = metricasPartida(), anterior = cargar(CLAVE_MEJOR);
    const actual = { ...m, tiempoFinal: calcularTiempoFinal(m), terminoEn: Date.now() };
    if (!anterior || compararJugadores(actual, anterior) < 0) guardar(CLAVE_MEJOR, actual);
  }

  function mostrarResultadoSala() {
    sesion.fase = "resultado";
    document.body.classList.remove("modoSala");
    $("fin").classList.add("oculto");
    const musica = $("musicaFondo"); if (musica) { musica.pause(); musica.currentTime = 0; }
    pintarResultado();
    mostrar("resultadoSala");
  }
  function pintarResultado() {
    const sala = sesion.sala || {};
    const lista = ordenarRanking(sala.jugadores);
    const yo = lista.find(j => j.id === sesion.uid);
    // Mientras llega el dato del servidor, se usan las métricas locales
    const m = yo && yo.estado === "termino" ? yo : { ...metricasPartida(), tiempoFinal: calcularTiempoFinal(metricasPartida()) };
    $("resultadoTitulo").textContent = m.gano ? "¡Bomba desactivada!" : "La bomba explotó";
    const puesto = yo ? lista.indexOf(yo) + 1 : 0;
    const faltan = lista.filter(j => j.estado !== "termino").length;
    $("resultadoPuesto").innerHTML = puesto
      ? (faltan ? `Vas en el puesto <b>${puesto}</b> de ${lista.length} <small>(faltan ${faltan} por terminar)</small>` : `Quedaste en el puesto <b>${puesto}</b> de ${lista.length}`)
      : "";
    $("resultadoMetricas").innerHTML = [
      ["Módulos", `${m.modulos || 0}/3`], ["Tiempo usado", formatoTiempo(m.tiempoUsado)],
      ["Errores", m.errores || 0], ["Pistas", m.pistas || 0], ["Tiempo final", formatoTiempo(m.tiempoFinal)],
    ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("");
    $("resultadoTabla").innerHTML = lista.map((j, i) => `
      <tr class="${j.id === sesion.uid ? "yo" : ""}">
        <td>${i + 1}</td><td class="celdaJugador">${filaJugador(j)}</td><td>${j.modulos || 0}/3</td>
        <td>${j.estado === "termino" ? formatoTiempo(j.tiempoFinal) : "<em>jugando…</em>"}</td>
      </tr>`).join("");
  }
  $("btnVolverInicio").onclick = () => {
    cerrarSesion(); borrar(CLAVE_SESION);
    mostrar(null);
    salirAlInicio();
  };

  // ---------- 6. Reconexión al recargar la página ----------
  (async function reconectar() {
    const guardada = cargar(CLAVE_SESION);
    if (!guardada || !Conexion.iniciar()) return;
    try {
      const usuario = await Conexion.esperarSesion();
      if (!usuario || usuario.uid !== guardada.id) return borrar(CLAVE_SESION);
      // Mientras se lee la sala, el jugador ve que se está reconectando (no el splash quieto)
      $("pantallaInicio") && $("pantallaInicio").classList.add("splashOculto");
      mostrarModo(`Volviendo a tu sala ${guardada.codigo}…`, "info");
      const sala = await Conexion.leerSala(guardada.codigo);
      const yo = sala && sala.jugadores && sala.jugadores[usuario.uid];
      if (!yo || (sala.estado === "cerrada" && yo.estado !== "termino")) { borrar(CLAVE_SESION); return mostrarModo(); }
      abrirSesion(guardada.codigo, usuario.uid);
    } catch (e) {
      console.warn("No se pudo reconectar a la sala:", e);
      // Se deja guardada la sesión: con "Entrar a sala" y el mismo código vuelve a su lugar
      mostrarModo(`No se pudo reconectar a la sala ${guardada.codigo}. Revisa tu internet y entra de nuevo con el mismo código.`);
    }
  })();
})();
