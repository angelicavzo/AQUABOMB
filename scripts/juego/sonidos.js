// ===== sonidos.js =====  VOLUMEN, INICIO Y DURACIÓN DE CADA SONIDO (aquí los ajustas)
//   volumen  : de 0 (silencio) a 1 (máximo).  Ej: 0.3 = bajito, 1 = fuerte.
//   inicio   : segundo desde donde empieza a sonar (para recortar el comienzo).
//   duracion : segundos que suena antes de cortarse (0 = hasta que termine el archivo).
//   bucle    : true = se repite sin parar.
const SONIDOS = {
  calamardo:     { archivo: "assets/musica/calamardo.mp3",        volumen: 1.0, inicio: 0, duracion: 11 },
  cancion_juego: { archivo: "assets/musica/cancion_juego.mp3",    volumen: 0.5, inicio: 0, duracion: 0, bucle: true },
  gana_juego:    { archivo: "assets/musica/gana_juego.mp3",       volumen: 0.9, inicio: 0, duracion: 8 },
  derrota_juego: { archivo: "assets/musica/derrota_juego.mp3",    volumen: 0.9, inicio: 0, duracion: 0 },
  disparo:       { archivo: "assets/musica/disparo_burbujar.mp3", volumen: 0.6, inicio: 0, duracion: 0 },
  cangreburguer: { archivo: "assets/musica/cangreburguer.mp3",    volumen: 0.9, inicio: 0, duracion: 0 },
};
// Video que aparece al ganar la bomba. inicio/fin en segundos (fin: 0 = hasta el final)
const VIDEO = { archivo: "assets/video/ganaste.mp4", volumen: 1.0, inicio: 0, fin: 0 };

const sonando = {};
function detenerSonido(nombre) {
  const a = sonando[nombre]; if (!a) return;
  clearTimeout(a._t); a.pause(); delete sonando[nombre];
}
function sonar(nombre) {
  const c = SONIDOS[nombre]; if (!c) return;
  const seguimiento = c.bucle || c.duracion;
  if (seguimiento) detenerSonido(nombre);
  const a = new Audio(c.archivo);
  a.volume = c.volumen; a.loop = !!c.bucle;
  if (c.inicio) a.addEventListener("loadedmetadata", () => { a.currentTime = c.inicio; });
  a.play().catch(() => {});           // si el archivo no existe, simplemente no suena
  if (seguimiento) { sonando[nombre] = a; if (c.duracion) a._t = setTimeout(() => detenerSonido(nombre), c.duracion * 1000); }
  return a;
}
