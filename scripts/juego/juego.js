// ===== juego.js =====  INTERFAZ Y FLUJO DE LA PARTIDA (aquí se conecta todo)
const TIEMPO_MODULO_SEGUNDOS = 120;
const TIEMPO_TOTAL_SEGUNDOS = 3 * TIEMPO_MODULO_SEGUNDOS;
const MODULOS = ["numeros", "cables", "serial"];
const NOMBRE_MODULO = { numeros: "Números", cables: "Cables", serial: "Código serial" };
const $ = id => document.getElementById(id);
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
 
const estado = { lenguaje: null, partida: [], activo: 0, tModulo: 0, tTotal: 0, reloj: null, pistas: 0, ultima: null, errorLinea: null, fin: true };
const editor = $("editor");
 
// ---------- inicio y fin ----------
function iniciar(lenguaje) {
  clearInterval(estado.reloj);
  estado.lenguaje = lenguaje; estado.activo = 0; estado.fin = false; estado.pistas = 0; estado.ultima = null;
  estado.partida = MODULOS.map(m => {
    const regla = elegirRegla(m), datos = generarDatos(m, regla);
    return { m, regla, datos, resuelto: false, codigo: textoInicial(m, datos, lenguaje) };
  });
  reglasPrevias = estado.partida.map(p => p.regla.id);
  estado.tTotal = TIEMPO_TOTAL_SEGUNDOS; estado.tModulo = TIEMPO_MODULO_SEGUNDOS;
  $("inicio").classList.add("oculto"); $("fin").classList.add("oculto");
  const nom = lenguaje === "python" ? "Python" : "C";
  $("etiquetaLenguaje").textContent = nom;
  $("tituloEjemplos").textContent = `Ejemplos de ${nom}`;
  $("tabLenguaje").textContent = nom;
  renderBloques(); renderBomba(); cargarModulo();
  alix("Soy Alix. Lee la consigna, mira el ejemplo de al lado y escribe tu código. Tienes dos minutos por módulo.");
  estado.reloj = setInterval(tic, 1000);
}
function tic() {
  estado.tModulo--; estado.tTotal--;
  if (estado.tModulo === 30) alix("Quedan 30 segundos. Ejecuta lo que llevas para ver qué sale.");
  if (estado.tModulo <= 0 || estado.tTotal <= 0) return terminar(false);
  renderRelojes();
}
function terminar(gano) {
  clearInterval(estado.reloj); estado.fin = true; renderRelojes();
  $("textoFin").textContent = gano ? "¡Lo lograste! Desactivaste los tres módulos." : "💥 ¡BOOM! Esta vez no alcanzó el tiempo. En la próxima partida las reglas serán otras.";
  $("fin").classList.remove("oculto");
}
 
// ---------- panel izquierdo (bomba) ----------
function renderRelojes() {
  $("tiempoTotal").textContent = mmss(Math.max(0, estado.tTotal));
  $("tiempoModulo").textContent = mmss(Math.max(0, estado.tModulo));
  $("tiempoModulo").classList.toggle("urgente", estado.tModulo <= 30);
}
function pintarDatos(p) {
  if (p.m === "numeros") return p.datos.map(n => `<span class="numero">${n}</span>`).join("");
  if (p.m === "cables") return p.datos.map(c => `<span class="cable" style="--color:${COLORES_CSS[c.color]}"><i></i>ID ${c.codigo}</span>`).join("");
  return `<span class="serial">${p.datos}</span>`;
}
function renderBomba() {
  renderRelojes();
  $("modulos").innerHTML = estado.partida.map((p, i) =>
    `<div class="modulo ${i === estado.activo ? "activo" : ""} ${p.resuelto ? "resuelto" : ""}">
       <h3>${NOMBRE_MODULO[p.m]}</h3><div class="datos">${pintarDatos(p)}</div></div>`).join("");
  $("restantes").textContent = `${estado.partida.filter(p => !p.resuelto).length} / 3`;
}
function alix(texto) { $("alix").textContent = texto; }
 
// ---------- panel de instrucciones ----------
function moduloActivo() { return estado.partida[estado.activo]; }
function cargarModulo() {
  const p = moduloActivo();
  estado.pistas = 0; estado.errorLinea = null;
  $("nombreModulo").textContent = NOMBRE_MODULO[p.m];
  $("consigna").textContent = p.regla.consigna;
  $("consejos").innerHTML = p.regla.consejos.map(c => `<li>${c}</li>`).join("");
  $("ejemplo").textContent = p.regla.ejemplo[estado.lenguaje];
  editor.value = p.codigo; actualizarLineas(); limpiarTerminal();
  log("info", "Escribe tu código y presiona Ejecutar para ver el resultado.");
  renderBomba();
}
$("btnComo").onclick = () => alix(moduloActivo().regla.consejos.join(" "));
$("btnPista").onclick = () => alix(estado.pistas++ === 0 ? "Compara tu consigna con el ejemplo: ¿qué parte cambia?" : moduloActivo().regla.pista);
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
function renderBloques() {
  $("bloques").innerHTML = "";
  BLOQUES[estado.lenguaje].forEach(b => {
    const d = document.createElement("div");
    d.className = "bloque"; d.textContent = b.nombre; d.draggable = true;
    d.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", b.codigo));
    d.addEventListener("click", () => { editor.setRangeText(b.codigo, editor.selectionStart, editor.selectionEnd, "end"); editor.focus(); editor.dispatchEvent(new Event("input")); });
    $("bloques").appendChild(d);
  });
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
    estado.errorLinea = e.linea; actualizarLineas();
    log("error", `línea ${e.linea} (${e.fase}): ${e.message}`);
    alix(e.fase === "ejecución" ? "El programa se detuvo mientras corría. Revisa el mensaje." : "Hay un detalle en la línea marcada. Compárala con la misma línea del ejemplo.");
  };
  if (r.error) return fallo(r.error);
  const x = correr(r);
  if (x.error) return fallo(x.error);
  log("info", "Salida: " + (x.salida.trim() || "(vacía)"));
  const v = verificar(p.m, x.salida, p.regla.esperado(p.datos));
  if (!v.ok) { log("error", `Se esperaba: ${v.esperado}. Tu programa mostró: ${v.obtenido}. Revisa la condición.`); return alix("Tu código funcionó, pero el resultado no coincide. Revisa la condición del if."); }
  log("ok", "¡Módulo desactivado!");
  p.resuelto = true;
  if (estado.partida.every(m => m.resuelto)) { renderBomba(); return terminar(true); }
  estado.activo = estado.partida.findIndex(m => !m.resuelto);
  estado.tModulo = TIEMPO_MODULO_SEGUNDOS;
  alix("¡Bien hecho! Módulo desactivado. Vamos con el siguiente.");
  cargarModulo();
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
 
// ---------- botones de inicio ----------
$("elegirPython").onclick = () => iniciar("python");
$("elegirC").onclick = () => iniciar("c");
$("nuevaPartida").onclick = () => { $("fin").classList.add("oculto"); $("inicio").classList.remove("oculto"); };