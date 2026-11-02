// ===== verificador.js =====  NIVEL DE VERIFICACIÓN (compara la salida con la respuesta esperada)
// Números y cables: compara los valores en orden, ignorando [ ] , espacios y saltos de línea.
// Serial: une los caracteres impresos y compara el texto exacto (mayúsculas incluidas).
function verificar(modulo, salida, esperado) {
  if (modulo === "serial") {
    const obtenido = salida.replace(/\s/g, "");
    return { ok: obtenido === esperado, esperado, obtenido };
  }
  const obtenido = (salida.match(/-?\d+/g) || []).map(Number);
  return { ok: obtenido.length === esperado.length && obtenido.every((n, i) => n === esperado[i]), esperado: esperado.join(" "), obtenido: obtenido.join(" ") };
}