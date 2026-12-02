// ===== ranking.js =====  CÁLCULO DEL RANKING (lo usan el juego y admin.html)
// Criterio estilo competencias de programación (ICPC):
//   1. Más módulos resueltos primero (3 > 2 > 1 > 0).
//   2. Si empatan, menor tiempo final = tiempo usado + penalizaciones.
//   3. Si sigue el empate, quien terminó primero.
const PENALIZACION_ERROR = 20;   // segundos que suma cada error
const PENALIZACION_PISTA = 10;   // segundos que suma cada pista

function calcularTiempoFinal(j) {
  return (j.tiempoUsado || 0) + PENALIZACION_ERROR * (j.errores || 0) + PENALIZACION_PISTA * (j.pistas || 0);
}

function compararJugadores(a, b) {
  const modulos = (b.modulos || 0) - (a.modulos || 0);
  if (modulos) return modulos;
  const tiempo = calcularTiempoFinal(a) - calcularTiempoFinal(b);
  if (tiempo) return tiempo;
  const terminoA = a.terminoEn || Infinity, terminoB = b.terminoEn || Infinity;
  return terminoA === terminoB ? 0 : terminoA < terminoB ? -1 : 1;
}

// jugadores = objeto { idJugador: datos } tal como viene de Firebase. Devuelve una lista ordenada.
function ordenarRanking(jugadores) {
  return Object.entries(jugadores || {})
    .map(([id, j]) => ({ id, ...j, tiempoFinal: calcularTiempoFinal(j) }))
    .sort(compararJugadores);
}

// Resumen de una sala para "Comparar grupos"
function resumenSala(codigo, sala) {
  const lista = ordenarRanking(sala.jugadores);
  const ganadores = lista.filter(j => j.gano);
  const promedio = arr => arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null;
  return {
    codigo,
    grupo: sala.grupo || codigo,
    lenguaje: sala.lenguaje,
    estado: sala.estado,
    creada: sala.creada || 0,
    jugadores: lista.length,
    porcentajeGano: lista.length ? (100 * ganadores.length) / lista.length : 0,
    mejor: lista[0] || null,
    promedioModulos: promedio(lista.map(j => j.modulos || 0)),
    promedioTiempoGanadores: promedio(ganadores.map(j => j.tiempoFinal)),
  };
}

// "mm:ss" para mostrar tiempos (acepta segundos)
function formatoTiempo(s) {
  s = Math.max(0, Math.round(s || 0));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

if (typeof module !== "undefined") module.exports = { PENALIZACION_ERROR, PENALIZACION_PISTA, calcularTiempoFinal, compararJugadores, ordenarRanking, resumenSala, formatoTiempo };
