// ===== datos.js =====  MANEJO DE DATOS DEL JUEGO (genera datos y el texto inicial del editor)
let reglasPrevias = []; // para no repetir la regla de la partida anterior
 
function elegirRegla(modulo) {
  const opciones = REGLAS[modulo].filter(r => !reglasPrevias.includes(r.id));
  return elegir(opciones.length ? opciones : REGLAS[modulo]);
}
 
function generarDatos(modulo, regla) {
  for (let i = 0; i < 200; i++) {
    const d = GENERADORES[modulo]();
    const esp = regla.esperado(d);
    const ok = !regla.filtro || (esp.length > 0 && esp.length < d.length);
    if (ok && (!regla.valido || regla.valido(d))) return d;
  }
  return GENERADORES[modulo]();
}
 
// Línea(s) de datos que aparece(n) ya escrita(s) en el editor
function lineaDatos(modulo, d, lenguaje) {
  const py = lenguaje === "python";
  if (modulo === "numeros")
    return py ? `numeros = [${d.join(", ")}]` : `int numeros[] = {${d.join(", ")}};\nint total = ${d.length};`;
  if (modulo === "cables")
    return py ? `cables = [${d.map(c => `(${c.codigo}, "${c.color}")`).join(", ")}]`
      : `int codigos[] = {${d.map(c => c.codigo).join(", ")}};\nchar *colores[] = {${d.map(c => `"${c.color}"`).join(", ")}};\nint total = ${d.length};`;
  return py ? `serial = "${d}"` : `char serial[] = "${d}";\nint total = ${d.length};`;
}
 
function textoInicial(modulo, d, lenguaje) {
  const c = lenguaje === "python" ? "#" : "//";
  return `${c} Escribe tu solución aquí.\n${lineaDatos(modulo, d, lenguaje)}\n${c} Tu código aquí\n`;
}