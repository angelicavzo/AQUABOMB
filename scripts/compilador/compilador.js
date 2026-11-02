// ===== compilador.js =====  Une todas las fases. Es lo ÚNICO que usa el juego.
//   const r = compilar(codigoDelEditor, "python" | "c");   -> r.error si algo falló
//   const x = correr(r);                                    -> x.salida o x.error
function compilar(fuente, lenguaje) {
  const r = { lenguaje, tokens: null, ast: null, simbolos: null, codigo: null, error: null };
  try {
    r.tokens = tokenizar(fuente, lenguaje);
    r.ast = new Parser(r.tokens, lenguaje).programa();
    r.simbolos = analizar(r.ast, lenguaje).tabla;
    r.codigo = generar(r.ast);
  } catch (e) { if (e instanceof ErrorCompilador) r.error = e; else throw e; }
  return r;
}
function correr(r) {
  try { return { salida: ejecutar(r.codigo).salida, error: null }; }
  catch (e) { if (e instanceof ErrorCompilador) return { salida: "", error: e }; throw e; }
}