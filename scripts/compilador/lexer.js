// ===== lexer.js =====  FASE 1: ANÁLISIS LÉXICO (autómatas finitos)
const PALABRAS_RESERVADAS = new Set(["for", "in", "if", "else", "and", "or", "not", "print", "True", "False", "int", "char"]);
const OPERADORES_DOBLES = ["==", "!=", "<=", ">=", "&&", "||", "++", "+=", "-="];
const OPERADORES_SIMPLES = "=<>+-*%/!";
const SIGNOS = "()[]{},:;.";
 
// Tabla de transiciones del autómata de identificadores y números.
// q1 = acepta identificador, q2 = acepta número, qE = error (ej: 12n)
const TABLA_ID_NUM = {
  q1: { letra: "q1", digito: "q1" },
  q2: { letra: "qE", digito: "q2" },
  qE: { letra: "qE", digito: "qE" },
};
 
function tipoCaracter(c) {
  if (/[A-Za-z_]/.test(c)) return "letra";
  if (/[0-9]/.test(c)) return "digito";
  return "otro";
}
 
function tokenizar(fuente, lenguaje) {
  const tokens = [];
  const pila = [0]; // niveles de sangría (solo Python)
  const lineas = fuente.split("\n");
 
  for (let i = 0; i < lineas.length; i++) {
    const texto = lineas[i].replace(/\r$/, "");
    const nLinea = i + 1;
    let p = 0;
    const antes = tokens.length;
 
    if (lenguaje === "python") {
      let sang = 0;
      while (p < texto.length && (texto[p] === " " || texto[p] === "\t")) { sang += texto[p] === "\t" ? 4 : 1; p++; }
      if (p >= texto.length || texto[p] === "#") continue; // línea vacía o comentario
      if (sang > pila[pila.length - 1]) { pila.push(sang); tokens.push({ t: "INDENT", v: "", l: nLinea }); }
      else {
        while (sang < pila[pila.length - 1]) { pila.pop(); tokens.push({ t: "DEDENT", v: "", l: nLinea }); }
        if (sang !== pila[pila.length - 1]) throw new ErrorCompilador("léxico", nLinea, "la sangría (espacios al inicio) no coincide con ninguna línea anterior.");
      }
    }
 
    while (p < texto.length) {
      const c = texto[p];
      if (c === " " || c === "\t") { p++; continue; }
      if ((lenguaje === "python" && c === "#") || (lenguaje === "c" && c === "/" && texto[p + 1] === "/")) break; // comentario
 
      // --- autómata de identificadores y números ---
      if (tipoCaracter(c) !== "otro") {
        let estado = tipoCaracter(c) === "letra" ? "q1" : "q2";
        const ini = p;
        while (p < texto.length) {
          const sig = TABLA_ID_NUM[estado][tipoCaracter(texto[p])];
          if (sig === undefined) break; // sin transición: el autómata termina
          estado = sig; p++;
        }
        const lex = texto.slice(ini, p);
        if (estado === "qE") throw new ErrorCompilador("léxico", nLinea, `«${lex}» no es un número válido.`);
        if (estado === "q2") tokens.push({ t: "NUM", v: lex, l: nLinea });
        else tokens.push({ t: PALABRAS_RESERVADAS.has(lex) ? "KW" : "ID", v: lex, l: nLinea });
        continue;
      }
 
      // --- cadenas y caracteres ---
      if (c === '"' || c === "'") {
        let s = ""; p++;
        while (p < texto.length && texto[p] !== c) {
          if (texto[p] === "\\" && p + 1 < texto.length) { s += texto[p + 1] === "n" ? "\n" : texto[p + 1]; p += 2; }
          else s += texto[p++];
        }
        if (p >= texto.length) throw new ErrorCompilador("léxico", nLinea, "falta cerrar las comillas del texto.");
        p++;
        tokens.push({ t: "STR", v: s, l: nLinea });
        continue;
      }
 
      // --- operadores (autómata que mira el siguiente carácter) ---
      const dos = texto.substr(p, 2);
      if (OPERADORES_DOBLES.includes(dos)) { tokens.push({ t: "OP", v: dos, l: nLinea }); p += 2; continue; }
      if (OPERADORES_SIMPLES.includes(c)) { tokens.push({ t: "OP", v: c, l: nLinea }); p++; continue; }
      if (SIGNOS.includes(c)) { tokens.push({ t: "SIGNO", v: c, l: nLinea }); p++; continue; }
      throw new ErrorCompilador("léxico", nLinea, `el símbolo «${c}» no se reconoce.`);
    }
    if (lenguaje === "python" && tokens.length > antes) tokens.push({ t: "NEWLINE", v: "", l: nLinea });
  }
  while (pila.length > 1) { pila.pop(); tokens.push({ t: "DEDENT", v: "", l: lineas.length }); }
  tokens.push({ t: "EOF", v: "", l: lineas.length });
  return tokens;
}