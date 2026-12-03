// ===== juego.js =====  INTERFAZ Y FLUJO DE LA PARTIDA (aquí se conecta todo)
const TIEMPO_MODULO_SEGUNDOS = 120;
const TIEMPO_TOTAL_SEGUNDOS = 3 * TIEMPO_MODULO_SEGUNDOS;
const MODULOS = ["numeros", "cables", "serial"];
const NOMBRE_MODULO = { numeros: "Números", cables: "Cables", serial: "Código serial" };
const $ = id => document.getElementById(id);
// La plantilla de la bomba tiene 5 cuadritos para números: siempre se generan 5
GENERADORES.numeros = () => Array.from({ length: 5 }, () => rnd(1, 30));
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

// Estados de BOMB DEFUSE. Solo se pasa a VICTORIA o DERROTA desde EN_JUEGO, y una sola vez.
const FASE = { INICIO: "inicio", EN_JUEGO: "en_juego", VICTORIA: "victoria", DERROTA: "derrota" };
// semilla: null en modo solo; un número en modo sala (todos reciben la misma bomba).
// errores y pistasTotal son de toda la partida (estado.pistas se reinicia en cada módulo).
const estado = { fase: FASE.INICIO, lenguaje: null, partida: [], activo: 0, tModulo: 0, tTotal: 0, reloj: null, pistas: 0, ultima: null, errorLinea: null, fin: true,
  semilla: null, errores: 0, pistasTotal: 0 };

// Métricas de la partida actual (se envían a la sala y sirven para el ranking)
function metricasPartida() {
  return {
    modulos: estado.partida.filter(p => p.resuelto).length,
    errores: estado.errores,
    pistas: estado.pistasTotal,
    tiempoUsado: TIEMPO_TOTAL_SEGUNDOS - Math.max(0, estado.tTotal),
    gano: estado.fase === FASE.VICTORIA,
  };
}
// Avisa a la sala (scripts/sala/) si existe y la partida es de sala. En modo solo no hace nada.
function avisarSala(final) {
  if (estado.semilla === null || typeof enviarProgresoSala !== "function") return;
  try { enviarProgresoSala(metricasPartida(), final); } catch (e) { console.warn("No se pudo avisar a la sala:", e); }
}
const editor = $("editor");

function detenerReloj() { clearInterval(estado.reloj); estado.reloj = null; }
function cambiarFase(fase) {
  estado.fase = fase;
  estado.fin = fase !== FASE.EN_JUEGO;   // "fin" bloquea editor, bloques, ejecutar y ayudas
  editor.readOnly = estado.fin;
}

// ---------- inicio y fin ----------
// semilla = null → modo solo (retos al azar). semilla = número → modo sala (misma bomba para todos).
// reanudar (solo sala, al reconectarse): { modulos, errores, pistas, tTotal, tModulo } para seguir donde iba.
function iniciar(lenguaje, semilla = null, reanudar = null) {
  detenerReloj();                        // nunca quedan dos relojes activos
  if (typeof cancelarCelebracion === "function") cancelarCelebracion();
  if (typeof cancelarDerrota === "function") cancelarDerrota();
  estado.lenguaje = lenguaje; estado.activo = 0; estado.pistas = 0; estado.ultima = null; estado.errorLinea = null;
  estado.semilla = semilla; estado.errores = 0; estado.pistasTotal = 0;
  if (semilla === null) usarAzar();
  else { usarSemilla(semilla); reglasPrevias = []; }   // sin esto, quien jugó solo antes recibiría otras reglas
  cambiarFase(FASE.EN_JUEGO);
  // Importante para el modo sala: todas las llamadas a rnd ocurren aquí, siempre en el mismo orden
  // (Números, Cables, Serial; en cada uno primero la regla y luego los datos).
  estado.partida = MODULOS.map(m => {
    const regla = elegirRegla(m), datos = generarDatos(m, regla);
    return { m, regla, datos, resuelto: false, codigo: textoInicial(m, datos, lenguaje) };
  });
  reglasPrevias = estado.partida.map(p => p.regla.id);
  estado.tTotal = TIEMPO_TOTAL_SEGUNDOS; estado.tModulo = TIEMPO_MODULO_SEGUNDOS;
  if (reanudar) {                        // los módulos se resuelven en orden: los primeros quedan resueltos
    estado.partida.slice(0, reanudar.modulos).forEach(p => { p.resuelto = true; });
    estado.activo = Math.min(reanudar.modulos, MODULOS.length - 1);
    estado.errores = reanudar.errores; estado.pistasTotal = reanudar.pistas;
    estado.tTotal = reanudar.tTotal; estado.tModulo = reanudar.tModulo;
  }
  $("inicio").classList.add("oculto"); ocultarResultado();
  const nom = lenguaje === "python" ? "Python" : "C";
  $("tituloEjemplos").textContent = `Ejemplos de ${nom}`;
  $("tabLenguaje").textContent = nom;
  $("panelCompilacion").classList.add("oculto");
  renderBloques(); renderBomba(); cargarModulo();
  alix("Soy Alix. Lee la consigna, mira el ejemplo de al lado y escribe tu código. Tienes dos minutos por módulo.");
  estado.reloj = setInterval(tic, 1000);
}
function tic() {
  if (estado.fase !== FASE.EN_JUEGO) return detenerReloj();
  estado.tModulo--; estado.tTotal--;
  if (estado.tModulo === 30) alix("Quedan 30 segundos. Ejecuta lo que llevas para ver qué sale.", "alerta");
  // Se acabó el tiempo del módulo (cualquiera de los tres) → DERROTA
  if (estado.tModulo <= 0 || estado.tTotal <= 0) return terminar(false);
  renderRelojes();
}
// gano = true → VICTORIA (solo si los tres módulos están resueltos); false → DERROTA
function terminar(gano) {
  if (estado.fase !== FASE.EN_JUEGO) return;                       // nunca dos resultados
  if (gano && !estado.partida.every(p => p.resuelto)) return;      // victoria solo con los 3 módulos
  detenerReloj();
  cambiarFase(gano ? FASE.VICTORIA : FASE.DERROTA);
  renderRelojes();
  avisarSala(true);                                                // resultado final (solo en modo sala)
  alix(gano ? "¡Lo lograste! Desactivaste los tres módulos." : "Esta vez no alcanzó el tiempo. Inténtalo de nuevo.", gano ? "alegre" : "alerta");
  // Victoria: primero la celebración (celebracion.js) y al final la pantalla ganaste_juego1.png
  if (gano && typeof celebrarVictoria === "function") return celebrarVictoria(() => mostrarResultado("pantallaVictoria"));
  // Derrota: primero la cinemática (derrota.js) y, ya en negro, la pantalla perdiste_juego1.png
  if (!gano && typeof derrotaCinematica === "function") return derrotaCinematica(() => mostrarResultado("pantallaDerrota"));
  mostrarResultado(gano ? "pantallaVictoria" : "pantallaDerrota");
}

// ---------- pantallas de resultado (imágenes con zonas de clic) ----------
// Coloca cada zona de clic sobre su botón dibujado. data-zona está en píxeles de la imagen original:
// se multiplican por factorX / factorY según el tamaño con el que se ve la imagen ahora mismo.
// La imagen llena la pantalla con object-fit: cover, así que se calcula su tamaño renderizado real
// (puede ser más grande que la pantalla) y cuánto queda desplazada por el recorte centrado.
function ajustarZonas(pantalla) {
  const img = pantalla.querySelector("img");
  const [anchoOriginal, altoOriginal] = img.dataset.original.split(" ").map(Number);
  // cover (computador): la imagen llena y se recorta → Math.max. contain (celular en vertical, responsive.css):
  // se ve completa con franjas → Math.min.
  const completa = getComputedStyle(img).objectFit === "contain";
  const escala = (completa ? Math.min : Math.max)(img.clientWidth / anchoOriginal, img.clientHeight / altoOriginal);
  const anchoRenderizado = anchoOriginal * escala, altoRenderizado = altoOriginal * escala;
  const factorX = anchoRenderizado / anchoOriginal, factorY = altoRenderizado / altoOriginal;
  const desplX = (img.clientWidth - anchoRenderizado) / 2, desplY = (img.clientHeight - altoRenderizado) / 2;
  pantalla.querySelectorAll(".zonaClic").forEach(b => {
    const [x, y, w, h] = b.dataset.zona.split(" ").map(Number);
    Object.assign(b.style, { left: desplX + x * factorX + "px", top: desplY + y * factorY + "px", width: w * factorX + "px", height: h * factorY + "px" });
  });
}
// Recalcula cuando la imagen cambia de tamaño (ventana, pantalla completa) o termina de cargar
const observadorZonas = new ResizeObserver(entradas => entradas.forEach(e => ajustarZonas(e.target.parentElement)));
document.querySelectorAll(".pantallaResultado img").forEach(img => {
  observadorZonas.observe(img);
  img.addEventListener("load", () => ajustarZonas(img.parentElement));
});
function mostrarResultado(id) {
  document.querySelectorAll(".pantallaResultado").forEach(p => p.classList.toggle("oculto", p.id !== id));
  $("fin").classList.remove("oculto");
  ajustarZonas($(id));
}
function ocultarResultado() {
  $("fin").classList.add("oculto");
  document.querySelectorAll(".pantallaResultado").forEach(p => p.classList.add("oculto"));
}
// JUGAR DE NUEVO: BOMB DEFUSE desde cero, con el mismo lenguaje (nuevos retos, datos y relojes)
function jugarDeNuevo() {
  if (estado.semilla !== null) return;   // en modo sala solo vale la primera partida
  if (estado.fase === FASE.VICTORIA || estado.fase === FASE.DERROTA) iniciar(estado.lenguaje); }
// CONTINUAR / JUGAR BONUS: el siguiente minijuego de AQUA BOMB, con la navegación que ya existe (minijuego.js).
// Debajo queda la selección de lenguaje, así al salir del minijuego se puede volver a jugar BOMB DEFUSE.
function irAlSiguienteMinijuego() {
  if (estado.semilla !== null) return;   // en modo sala no hay bonus: se ve el ranking
  if (estado.fase !== FASE.VICTORIA && estado.fase !== FASE.DERROTA) return;
  cambiarFase(FASE.INICIO); ocultarResultado(); $("inicio").classList.remove("oculto");
  abrirMinijuego();
}
// SALIR: vuelve a la pantalla de introducción de AQUA BOMB (título + PLAY)
function salirAlInicio() {
  detenerReloj(); cambiarFase(FASE.INICIO); ocultarResultado(); $("inicio").classList.remove("oculto");
  const musica = $("musicaFondo"); if (musica) { musica.pause(); musica.currentTime = 0; }
  const splash = $("pantallaInicio"); if (splash) splash.classList.remove("splashOculto");
}

// ---------- panel izquierdo (bomba) ----------
function renderRelojes() {
  $("tiempoTotal").textContent = mmss(Math.max(0, estado.tTotal));
  $("tiempoModulo").textContent = mmss(Math.max(0, estado.tModulo));
  $("tiempoModulo").classList.toggle("urgente", !estado.fin && estado.tModulo <= 30);
}
function pintarDatos(p) {
  if (p.m === "numeros") return p.datos.map(n => `<span class="numero">${n}</span>`).join("");
  if (p.m === "cables") return p.datos.map((c, i) => dibujarCable(COLORES_CSS[c.color], c.codigo, c.color, i)).join("");
  return `<span class="serial">${p.datos}</span>`;
}
// Cada módulo tiene su recuadro fijo en el HTML: #mod-numeros, #mod-cables, #mod-serial
// Dibuja un cable "incrustado" en la bomba: sale de un enchufe metálico arriba, baja recto
// y entra en otro enchufe abajo. Tiene sombra sobre el panel y una etiqueta de cartón con el número.
function dibujarCable(color, codigo, nombreColor, i) {
  const giro = 0;                                          // inclinación de la etiqueta (0 = derecha)
  const enchufe = y => `
    <rect x="5" y="${y}" width="26" height="13" rx="4" fill="url(#metalCable)" stroke="#111522" stroke-width="2"/>
    <circle cx="9" cy="${y + 6.5}" r="1.3" fill="#3a4258"/><circle cx="27" cy="${y + 6.5}" r="1.3" fill="#3a4258"/>
    <ellipse cx="18" cy="${y + 6.5}" rx="6.5" ry="3.2" fill="#0b0e18"/>`;
  const casquillo = y => `<rect x="11.5" y="${y}" width="13" height="6" rx="1.5" fill="#d7dbe4" stroke="#111522" stroke-width="1.6"/>`;
  return `<span class="cable" title="cable ${nombreColor}">
  <svg viewBox="-2 0 40 124" aria-hidden="true">
    <defs><linearGradient id="metalCable" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9c0cf"/><stop offset=".5" stop-color="#7e879c"/><stop offset="1" stop-color="#5b6377"/>
    </linearGradient></defs>
    <path d="M21.5 18 L21.5 110" stroke="#00000059" stroke-width="13" stroke-linecap="round"/>
    ${enchufe(2)}${enchufe(108)}
    <path d="M18 18 L18 108" stroke="#111522" stroke-width="14"/>
    <path d="M18 18 L18 108" stroke="${color}" stroke-width="10"/>
    <path d="M15.5 20 L15.5 106" stroke="#ffffff80" stroke-width="2.4" stroke-linecap="round"/>
    ${casquillo(14)}${casquillo(103)}
    <g transform="translate(18 60) rotate(${giro})">
      <path d="M0 -26 L0 -14" stroke="#e8e2d0" stroke-width="1.6"/>
      <path d="M-14 -9 L-7 -16 L7 -16 L14 -9 L14 17 L-14 17 Z" fill="#eab676" stroke="#3b2a14" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="0" cy="-10" r="2.2" fill="#3b2a14"/>
      <text x="0" y="11" text-anchor="middle" class="numeroCable">${codigo}</text>
    </g>
  </svg></span>`;
}
// Candado (assets/candado.png): uno por módulo, partido en dos mitades para poder romperlo
function obtenerCandado(slot) {
  let c = slot.querySelector(".candado");
  if (!c) {
    c = document.createElement("span");
    c.className = "candado";
    c.innerHTML = '<i class="mitad izq"></i><i class="mitad der"></i>';
    slot.appendChild(c);
  }
  return c;
}
// Efecto al desbloquear: el candado se sacude, se parte en dos, las mitades caen y se desvanecen,
// y después aparecen los datos del módulo
function romperCandado(slot, candado) {
  candado.classList.remove("visible");
  candado.classList.add("rompiendo");
  slot.classList.add("revelando");
  setTimeout(() => { candado.classList.remove("rompiendo"); slot.classList.remove("revelando"); }, 1500);
}
function renderBomba() {
  renderRelojes();
  estado.partida.forEach((p, i) => {
    const slot = $("mod-" + p.m);
    slot.classList.toggle("activo", i === estado.activo && !p.resuelto);
    slot.classList.toggle("resuelto", p.resuelto);
    // Bloqueado: todavía no le toca (ni está activo ni resuelto). Se desbloquea al ganar el anterior.
    const bloqueado = !p.resuelto && i !== estado.activo;
    const estabaBloqueado = slot.classList.contains("bloqueado");
    slot.classList.toggle("bloqueado", bloqueado);
    slot.querySelector(".datos").innerHTML = pintarDatos(p);
    const candado = obtenerCandado(slot);
    if (estabaBloqueado && !bloqueado) romperCandado(slot, candado);   // se acaba de desbloquear
    else candado.classList.toggle("visible", bloqueado);
  });
  $("restantes").textContent = `${estado.partida.filter(p => !p.resuelto).length} / 3`;
}
// cara: "neutral" | "alerta" | "alegre" | "concentrada"  (cambia la imagen de Alix)
function alix(texto, cara = "neutral") {
  $("alix").textContent = texto;
  $("alixPersonaje").dataset.cara = cara;
}

// ---------- panel de instrucciones ----------
function moduloActivo() { return estado.partida[estado.activo]; }
// Ejemplo con un comentario arriba que explica qué resuelve y en qué se diferencia del reto.
// Las líneas de comentario (# en Python, // en C) se resaltan en otro color.
function pintarEjemplo(regla) {
  const marca = estado.lenguaje === "python" ? "#" : "//";
  const encabezado = regla.trata ? `${marca} EJEMPLO: ${regla.trata[0]}\n${marca} ${regla.trata[1]}\n\n` : "";
  const texto = encabezado + regla.ejemplo[estado.lenguaje];
  const escapar = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return texto.split("\n").map(linea => {
    const l = escapar(linea), limpio = linea.trim();
    if (limpio.startsWith("# EJEMPLO") || limpio.startsWith("// EJEMPLO")) return `<span class="ejTitulo">${l}</span>`;
    if (limpio.startsWith("#") || limpio.startsWith("//")) return `<span class="ejComentario">${l}</span>`;
    return l;
  }).join("\n");
}
function cargarModulo() {
  const p = moduloActivo();
  estado.pistas = 0; estado.errorLinea = null;
  $("nombreModulo").textContent = "Módulo: " + NOMBRE_MODULO[p.m];
  $("consigna").textContent = p.regla.consigna;
  $("consejos").innerHTML = p.regla.consejos.map(c => `<li>${c}</li>`).join("");
  $("ejemplo").innerHTML = pintarEjemplo(p.regla);
  renderBloques();   // los bloques se adaptan al módulo
  editor.value = p.codigo; actualizarLineas(); limpiarTerminal();
  log("info", "Escribe tu código y presiona Ejecutar para ver el resultado.");
  renderBomba();
}
$("btnComo").onclick = () => { if (!estado.fin) alix(moduloActivo().regla.consejos.join(" "), "concentrada"); };
$("btnPista").onclick = () => {
  if (estado.fin) return;
  estado.pistasTotal++;                  // total de la partida (para el ranking)
  avisarSala(false);
  alix(estado.pistas++ === 0 ? "Compara tu consigna con el ejemplo: ¿qué parte cambia?" : moduloActivo().regla.pista, "concentrada");
};
$("btnEjemplo").onclick = () => $("panelEjemplos").classList.toggle("plegado");

// ---------- editor ----------
function actualizarLineas() {
  const n = editor.value.split("\n").length;
  $("lineas").innerHTML = Array.from({ length: n }, (_, i) => `<div class="${estado.errorLinea === i + 1 ? "lineaError" : ""}">${i + 1}</div>`).join("");
  $("lineas").scrollTop = editor.scrollTop;
}
editor.addEventListener("input", () => { if (!estado.fin) moduloActivo().codigo = editor.value; estado.errorLinea = null; actualizarLineas(); });
editor.addEventListener("scroll", () => { $("lineas").scrollTop = editor.scrollTop; });
editor.addEventListener("keydown", e => {
  if (e.key === "Tab") { e.preventDefault(); const s = editor.selectionStart; editor.setRangeText("    ", s, editor.selectionEnd, "end"); editor.dispatchEvent(new Event("input")); }
});
// Los bloques cambian según el módulo activo (usan sus variables: numeros, cables o serial)
function renderBloques() {
  $("bloques").innerHTML = "";
  const modulo = estado.partida.length ? moduloActivo().m : "numeros";
  BLOQUES[estado.lenguaje].filter(b => !b.soloEn || b.soloEn.includes(modulo)).forEach(b => {
    const codigo = typeof b.codigo === "string" ? b.codigo : b.codigo[modulo];
    const d = document.createElement("div");
    d.className = "bloque"; d.textContent = b.nombre; d.draggable = true;
    if (b.ayuda) { d.dataset.ayuda = b.ayuda + "\n(Haz clic o arrástralo al editor)"; d.setAttribute("aria-label", b.ayuda); }
    d.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", codigo.replace(/[«»¦]/g, "")));
    d.addEventListener("click", () => insertarBloque(codigo));
    $("bloques").appendChild(d);
  });
}
// Inserta el bloque donde está el cursor, con la sangría de esa línea (un if dentro de un for queda
// bien sangrado). Si tiene un espacio «para completar», lo deja seleccionado; si no, el cursor va a "¦".
function insertarBloque(codigo) {
  if (estado.fin) return;                // en victoria/derrota el módulo ya no se puede tocar
  const inicio = editor.selectionStart;
  const lineaActual = editor.value.slice(editor.value.lastIndexOf("\n", inicio - 1) + 1, inicio);
  const sangria = lineaActual.match(/^[ \t]*/)[0];
  const marcas = {}; let limpio = "";
  for (const c of codigo.replace(/\n/g, "\n" + sangria)) {
    if ("«»¦".includes(c)) marcas[c] = limpio.length; else limpio += c;
  }
  editor.setRangeText(limpio, inicio, editor.selectionEnd, "end");
  editor.focus();
  if (marcas["«"] !== undefined && marcas["»"] > marcas["«"]) editor.setSelectionRange(inicio + marcas["«"], inicio + marcas["»"]);
  else if (marcas["¦"] !== undefined) editor.setSelectionRange(inicio + marcas["¦"], inicio + marcas["¦"]);
  editor.dispatchEvent(new Event("input"));
}

// ---------- terminal ----------
function limpiarTerminal() { $("terminal").innerHTML = ""; }
function log(tipo, texto) {
  const d = document.createElement("div"); d.className = "ln " + tipo;
  const et = document.createElement("span"); et.className = "etiqueta"; et.textContent = tipo === "ok" ? "OK" : tipo === "error" ? "ERROR" : "INFO";
  d.appendChild(et); d.appendChild(document.createTextNode(" " + texto));
  $("terminal").appendChild(d); $("terminal").scrollTop = $("terminal").scrollHeight;
}

// ---------- ejecutar ----------
function ejecutarCodigo() {
  if (estado.fin) return;
  limpiarTerminal();
  const p = moduloActivo(); p.codigo = editor.value;
  const r = compilar(editor.value, estado.lenguaje); estado.ultima = r;
  const fallo = e => {
    estado.errores++;                    // error de compilación o de ejecución
    avisarSala(false);
    estado.errorLinea = e.linea; actualizarLineas();
    log("error", `línea ${e.linea} (${e.fase}): ${e.message}`);
    alix(e.fase === "ejecución" ? "El programa se detuvo mientras corría. Revisa el mensaje." : "Hay un detalle en la línea marcada. Compárala con la misma línea del ejemplo.", "alerta");
  };
  if (r.error) return fallo(r.error);
  const x = correr(r);
  if (x.error) return fallo(x.error);
  log("info", "Salida: " + (x.salida.trim() || "(vacía)"));
  const v = verificar(p.m, x.salida, p.regla.esperado(p.datos));
  if (!v.ok) { estado.errores++; avisarSala(false); log("error", `Se esperaba: ${v.esperado}. Tu programa mostró: ${v.obtenido}. Revisa la condición.`); return alix("Tu código funcionó, pero el resultado no coincide. Revisa la condición del if.", "alerta"); }
  log("ok", `¡Módulo ${NOMBRE_MODULO[p.m]} aceptado!`);
  p.resuelto = true;
  if (estado.partida.every(m => m.resuelto)) { renderBomba(); return terminar(true); }   // terminar() envía el final
  avisarSala(false);                     // progreso: un módulo más resuelto
  estado.activo = estado.partida.findIndex(m => !m.resuelto);
  estado.tModulo = TIEMPO_MODULO_SEGUNDOS;
  cargarModulo();
  const siguiente = NOMBRE_MODULO[moduloActivo().m];
  log("ok", `¡Módulo ${NOMBRE_MODULO[p.m]} aceptado!`);   // se repite porque cargarModulo limpia la consola
  log("info", `Se desbloqueó el módulo ${siguiente}.`);
  alix(`¡Bien hecho! ${NOMBRE_MODULO[p.m]} aceptado. Se desbloqueó ${siguiente}.`, "alegre");
}
$("btnEjecutar").onclick = ejecutarCodigo;

// ---------- panel "Ver compilación" ----------
function verTab(tab) {
  const r = estado.ultima; let txt = "Ejecuta tu código primero.";
  if (r) {
    const nada = "(esta fase no se completó)";
    if (tab === "tokens") txt = r.tokens ? r.tokens.map(t => `línea ${t.l}\t${t.t}\t${t.v}`).join("\n") : nada;
    if (tab === "arbol") txt = r.ast ? JSON.stringify(r.ast, (k, v) => k === "l" ? undefined : v, 2) : nada;
    if (tab === "simbolos") txt = r.simbolos ? r.simbolos.map(s => `${s.nombre}\t${s.tipo}\tlínea ${s.linea}\t${s.ambito}`).join("\n") : nada;
    if (tab === "codigo") txt = r.codigo ? r.codigo.map((i, k) => `${String(k + 1).padStart(3)}  ${textoInstruccion(i).padEnd(32)} ; línea ${i.l}`).join("\n") : nada;
    if (r.error) txt = `[Se detuvo en la fase ${r.error.fase}: ${r.error.message}]\n\n` + txt;
  }
  $("contenidoCompilacion").textContent = txt;
}
$("btnCompilacion").onclick = () => { $("panelCompilacion").classList.toggle("oculto"); verTab("tokens"); };
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => verTab(b.dataset.tab));

// ---------- botones de inicio, fin y salir ----------
$("elegirPython").onclick = () => iniciar("python");
$("elegirC").onclick = () => iniciar("c");
$("derrotaJugarNuevo").onclick = jugarDeNuevo;
$("derrotaBonus").onclick = irAlSiguienteMinijuego;
$("victoriaContinuar").onclick = irAlSiguienteMinijuego;
$("victoriaJugarNuevo").onclick = jugarDeNuevo;
$("victoriaSalir").onclick = salirAlInicio;
$("btnCerrar").onclick = () => {
  if (!estado.fin && !confirm("¿Salir de la partida? Se perderá el progreso.")) return;
  detenerReloj(); cambiarFase(FASE.INICIO);
  ocultarResultado(); $("inicio").classList.remove("oculto");
};