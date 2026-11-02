// ===== errores.js =====
// Error propio del compilador. "fase" dice dónde falló: léxico, sintáctico, semántico, ejecución.
class ErrorCompilador extends Error {
  constructor(fase, linea, mensaje) {
    super(mensaje);
    this.fase = fase;
    this.linea = linea;
  }
}