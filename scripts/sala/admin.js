// ===== admin.js =====  PANEL DEL PROFE (admin.html)
// La seguridad real está en database.rules.json: aunque alguien abra esta página,
// sin una cuenta que esté en admins/ no puede leer ni cambiar nada.
(function () {
  const $ = id => document.getElementById(id);
  const NOMBRE_LENGUAJE = { python: "Python", c: "C" };
  const NOMBRE_ESTADO = { espera: "En espera", jugando: "Jugando", cerrada: "Cerrada" };
  const ESTADO_JUGADOR = { esperando: "esperando", jugando: "jugando…", termino: "terminó" };
  const escapar = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let salas = {}, actual = null, dejarDeEscuchar = null, podioVisible = false;

  function verSolo(id) { ["pantallaLogin", "panelAdmin", "avisoAdmin"].forEach(p => $(p).classList.toggle("oculto", p !== id)); }
  function mensajeLogin(t, tipo = "error") { $("mensajeLogin").textContent = t; $("mensajeLogin").dataset.tipo = tipo; }

  if (!Conexion.iniciar()) {
    $("avisoAdmin").textContent = "Firebase no está disponible: revisa la conexión a internet o completa scripts/sala/firebase-config.js.";
    verSolo("avisoAdmin");
    return;
  }

  // ---------- sesión ----------
  Conexion.esperarSesion().then(u => (u && !u.isAnonymous ? comprobarAdmin(u) : verSolo("pantallaLogin")));

  $("formLogin").addEventListener("submit", async e => {
    e.preventDefault();
    $("btnEntrarAdmin").disabled = true; mensajeLogin("Entrando…", "info");
    try {
      const u = await Conexion.entrarAdmin($("correoAdmin").value.trim(), $("claveAdmin").value);
      await comprobarAdmin(u);
    } catch (err) {
      console.warn(err);
      mensajeLogin(/network/i.test(err.code || "") ? "No hay conexión con Firebase." : "Correo o contraseña incorrectos.");
    } finally {
      $("btnEntrarAdmin").disabled = false; $("claveAdmin").value = "";
    }
  });

  async function comprobarAdmin(u) {
    if (!(await Conexion.esAdmin(u.uid))) {
      await Conexion.cerrarSesion();
      verSolo("pantallaLogin");
      return mensajeLogin("No tienes acceso.");
    }
    $("usuarioAdmin").textContent = u.email || "";
    $("btnCerrarSesion").classList.remove("oculto");
    mensajeLogin("");
    verSolo("panelAdmin");
    $("urlJuego").textContent = location.host ? location.host + location.pathname.replace(/admin\.html$/, "") : "la página del juego";
    $("textoPenalizacion").textContent = `${PENALIZACION_ERROR} s por error + ${PENALIZACION_PISTA} s por pista`;
    dejarDeEscuchar = Conexion.escucharSalas(datos => { salas = datos || {}; pintarTodo(); });
    const deLaUrl = location.hash.slice(1).toUpperCase();
    if (deLaUrl) abrirSala(deLaUrl);
  }

  $("btnCerrarSesion").onclick = async () => {
    if (dejarDeEscuchar) dejarDeEscuchar();
    await Conexion.cerrarSesion();
    location.hash = ""; location.reload();
  };

  // ---------- crear sala ----------
  $("formCrear").addEventListener("submit", async e => {
    e.preventDefault();
    const grupo = $("grupoNuevo").value.trim().replace(/\s+/g, " ");
    if (!grupo) return mensajeCrear("Escribe el nombre del grupo.");
    $("btnCrearSala").disabled = true;
    try {
      const codigo = await Conexion.crearSala(grupo, $("lenguajeNuevo").value);
      $("grupoNuevo").value = "";
      mensajeCrear(`Sala ${codigo} creada.`, "info");
      abrirSala(codigo);
    } catch (err) {
      console.warn(err);
      mensajeCrear("No se pudo crear la sala: " + (err.message || err));
    } finally {
      $("btnCrearSala").disabled = false;
    }
  });
  function mensajeCrear(t, tipo = "error") { $("mensajeCrear").textContent = t; $("mensajeCrear").dataset.tipo = tipo; }

  // ---------- lista de salas ----------
  const ordenarSalas = () => Object.entries(salas).sort((a, b) => (b[1].creada || 0) - (a[1].creada || 0));
  function pintarTodo() { pintarListaSalas(); pintarComparacion(); if (actual) pintarSala(); }

  function pintarListaSalas() {
    const lista = ordenarSalas();
    $("listaSalas").innerHTML = lista.length ? lista.map(([codigo, s]) => `
      <li class="${codigo === actual ? "actual" : ""}">
        <button data-abrir="${codigo}" class="itemSala">
          <b class="codigoMini">${codigo}</b>
          <span>${escapar(s.grupo)}<small>${NOMBRE_LENGUAJE[s.lenguaje] || ""} · ${Object.keys(s.jugadores || {}).length} jugadores</small></span>
          <i class="insignia ${s.estado}">${NOMBRE_ESTADO[s.estado] || s.estado}</i>
        </button>
      </li>`).join("") : "<li class='vacio'>Todavía no hay salas.</li>";
    $("listaSalas").querySelectorAll("[data-abrir]").forEach(b => b.onclick = () => abrirSala(b.dataset.abrir));
  }

  function abrirSala(codigo) {
    actual = codigo; podioVisible = false;
    history.replaceState(null, "", "#" + codigo);
    pintarTodo();
  }

  // ---------- vista de la sala ----------
  function pintarSala() {
    const s = salas[actual];
    if (!s) { $("vistaSala").classList.add("oculto"); return; }
    $("vistaSala").classList.remove("oculto");
    $("codigoGrande").textContent = actual;
    $("grupoSala").textContent = s.grupo;
    $("lenguajeSala").textContent = NOMBRE_LENGUAJE[s.lenguaje] || s.lenguaje;
    $("estadoSala").textContent = NOMBRE_ESTADO[s.estado] || s.estado;
    $("estadoSala").className = "insignia " + s.estado;

    const ranking = ordenarRanking(s.jugadores);
    const terminaron = ranking.length > 0 && ranking.every(j => j.estado === "termino");
    $("btnIniciar").classList.toggle("oculto", s.estado !== "espera");
    $("btnIniciar").disabled = ranking.length === 0;
    $("btnCerrarSala").classList.toggle("oculto", s.estado === "cerrada");
    $("btnPodio").textContent = podioVisible ? "Ocultar podio" : "🏆 Ver podio";
    $("btnPodio").classList.toggle("oculto", s.estado === "espera");
    $("btnPresentar").classList.toggle("oculto", s.estado === "espera" || !s.jugadores);

    // Jugadores (con opción de expulsar mientras la sala no esté cerrada)
    $("cuantosJugadores").textContent = ranking.length;
    const porLlegada = [...ranking].sort((a, b) => (a.unido || 0) - (b.unido || 0));
    $("jugadoresSala").innerHTML = porLlegada.map(j => `
      <li>${filaJugador(j)}
        ${s.estado !== "cerrada" ? `<button class="expulsar" data-expulsar="${j.id}" title="Expulsar a ${escapar(j.nombre)}">✕</button>` : ""}
      </li>`).join("") || "<li class='vacio'>Esperando jugadores…</li>";
    $("jugadoresSala").querySelectorAll("[data-expulsar]").forEach(b => b.onclick = () => expulsar(b.dataset.expulsar));

    // Ranking en vivo
    $("rankingSala").innerHTML = ranking.map((j, i) => `
      <tr class="${j.gano ? "gano" : ""}">
        <td>${i + 1}</td><td class="celdaJugador">${filaJugador(j)}</td>
        <td><span class="barraModulos" style="--m:${j.modulos || 0}"></span>${j.modulos || 0}/3</td>
        <td>${j.errores || 0}</td><td>${j.pistas || 0}</td>
        <td>${formatoTiempo(j.tiempoUsado)}</td><td><b>${formatoTiempo(j.tiempoFinal)}</b></td>
        <td>${j.estado === "termino" ? (j.gano ? "✔ desactivó" : "💥 explotó") : ESTADO_JUGADOR[j.estado] || ""}</td>
      </tr>`).join("") || "<tr><td colspan='8' class='vacio'>Sin jugadores todavía.</td></tr>";

    // Podio: se muestra solo al final (sala cerrada o todos terminaron) o si el profe lo pide
    const verPodio = podioVisible || s.estado === "cerrada" || (s.estado === "jugando" && terminaron);
    $("podio").classList.toggle("oculto", !verPodio || ranking.length === 0);
    if (verPodio) pintarPodio(ranking.slice(0, 3));
  }

  function filaJugador(j) {
    const p = buscarPersonaje(j.personaje);
    return `<img class="iconoPersonaje" src="${p.imagen}" alt="${escapar(p.nombre)}" title="${escapar(p.nombre)}"><span class="nombreJugador">${escapar(j.nombre)}</span>`;
  }

  function pintarPodio(top) {
    const orden = [1, 0, 2];                          // 2.º, 1.º, 3.º (el primero al centro)
    $("podio").innerHTML = orden.filter(i => top[i]).map(i => {
      const j = top[i], p = buscarPersonaje(j.personaje);
      return `<div class="escalon puesto${i + 1}">
        <img src="${p.imagen}" alt="${escapar(p.nombre)}">
        <b>${escapar(j.nombre)}</b>
        <small>${j.modulos || 0}/3 · ${formatoTiempo(j.tiempoFinal)}</small>
        <div class="bloquePodio">${i + 1}</div>
      </div>`;
    }).join("");
  }

  $("btnIniciar").onclick = async () => {
    const s = salas[actual]; if (!s || s.estado !== "espera") return;
    const n = Object.keys(s.jugadores || {}).length;
    if (!confirm(`¿Iniciar la partida para los ${n} jugadores de ${s.grupo}? Después ya nadie más podrá entrar.`)) return;
    try { await Conexion.iniciarSala(actual); } catch (e) { alert("No se pudo iniciar: " + e.message); }
  };
  $("btnPodio").onclick = () => { podioVisible = !podioVisible; pintarSala(); };
  // Podio con suspenso en pantalla completa, para proyectar en el salón
  $("btnPresentar").onclick = () => {
    const s = salas[actual]; if (!s) return;
    const ranking = ordenarRanking(s.jugadores);
    if (!ranking.length) return;
    const faltan = ranking.filter(j => j.estado !== "termino").length;
    if (faltan && !confirm(`Todavía ${faltan === 1 ? "falta 1 jugador" : `faltan ${faltan} jugadores`} por terminar. ¿Presentar el podio igual?`)) return;
    Presentacion.abrir(s.grupo, ranking);
  };
  $("btnCerrarSala").onclick = async () => {
    const s = salas[actual]; if (!s) return;
    const faltan = Object.values(s.jugadores || {}).filter(j => j.estado !== "termino").length;
    const aviso = faltan ? `\nOjo: ${faltan} jugador(es) todavía no terminan; ya no podrán enviar su resultado.` : "";
    if (!confirm(`¿Cerrar la sala ${actual}?${aviso}`)) return;
    try { await Conexion.cerrarSala(actual); } catch (e) { alert("No se pudo cerrar: " + e.message); }
  };
  async function expulsar(uid) {
    const j = (salas[actual].jugadores || {})[uid]; if (!j) return;
    if (!confirm(`¿Expulsar a ${j.nombre}? No podrá volver a entrar a esta sala.`)) return;
    try { await Conexion.expulsarJugador(actual, uid); } catch (e) { alert("No se pudo expulsar: " + e.message); }
  }

  // ---------- comparar grupos ----------
  function pintarComparacion() {
    const filas = ordenarSalas().map(([codigo, s]) => resumenSala(codigo, s));
    $("tablaGrupos").innerHTML = filas.map(r => `
      <tr>
        <td>${escapar(r.grupo)}</td><td class="codigoMini">${r.codigo}</td><td>${r.jugadores}</td>
        <td><span class="barraPorcentaje" style="--p:${r.porcentajeGano}%"></span>${Math.round(r.porcentajeGano)} %</td>
        <td>${r.mejor ? `<span class="celdaJugador">${filaJugador(r.mejor)}</span>` : "—"}</td>
        <td>${r.promedioModulos === null ? "—" : r.promedioModulos.toFixed(1)}</td>
        <td>${r.promedioTiempoGanadores === null ? "—" : formatoTiempo(r.promedioTiempoGanadores)}</td>
        <td><button class="borrarSala" data-borrar="${r.codigo}" title="Borrar ${escapar(r.grupo)}">🗑 Borrar</button></td>
      </tr>`).join("") || "<tr><td colspan='8' class='vacio'>Sin salas.</td></tr>";
    $("tablaGrupos").querySelectorAll("[data-borrar]").forEach(b => b.onclick = () => borrarSala(b.dataset.borrar));
  }

  // Borra la sala completa (con sus jugadores). Si había jugadores conectados, ven "La sala ya no existe".
  async function borrarSala(codigo) {
    const s = salas[codigo]; if (!s) return;
    const n = Object.keys(s.jugadores || {}).length;
    const aviso = s.estado === "jugando" ? "\nOjo: esta sala está JUGANDO ahora mismo." : "";
    if (!confirm(`¿Borrar el grupo "${s.grupo}" (sala ${codigo}) con sus ${n} jugadores?${aviso}\nDesaparece también de Comparar grupos y no se puede deshacer.`)) return;
    try {
      await Conexion.borrarSala(codigo);
      if (actual === codigo) { actual = null; history.replaceState(null, "", location.pathname); }
    } catch (e) { alert("No se pudo borrar: " + e.message); }
  }
})();
