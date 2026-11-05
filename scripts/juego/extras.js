// ===== extras.js =====  Calamardo (últimos 5 s) y botón JUEGO.
// No modifica juego.js: solo "envuelve" sus funciones. Cárgalo DESPUÉS de juego.js.
(function () {
  const SEGUNDOS_CALAMARDO = 5;     // cuando falten estos segundos empieza a sonar calamardo.mp3
  const $ = id => document.getElementById(id);
  const ticOriginal = window.tic, terminarOriginal = window.terminar, cargarOriginal = window.cargarModulo;

  // 1) Calamardo: suena 10 s en total (5 antes de explotar + 5 después)
  window.tic = function () {
    if (minijuegoActivo()) return;                 // la bomba se pausa mientras juegas
    ticOriginal();
    if (!estado.fin && (estado.tModulo === SEGUNDOS_CALAMARDO || estado.tTotal === SEGUNDOS_CALAMARDO)) sonar("calamardo");
  };
  window.cargarModulo = function () { detenerSonido("calamardo"); cargarOriginal(); };   // módulo resuelto = se calla

  // 2) Botón JUEGO (a la izquierda de la X). Al ganar o perder, el paso al minijuego
  //    lo dan CONTINUAR / JUGAR BONUS de las pantallas de resultado (juego.js).
  const btnTop = document.createElement("button");
  btnTop.id = "btnJuego"; btnTop.textContent = "JUEGO";
  $("btnCerrar").parentNode.insertBefore(btnTop, $("btnCerrar"));
  btnTop.onclick = abrirMinijuego;

  window.terminar = function (gano) {
    terminarOriginal(gano);
    if (gano) detenerSonido("calamardo");
  };

  // 3) Limpieza al salir / volver a jugar / abrir el juego
  ["victoriaSalir", "victoriaJugarNuevo", "derrotaJugarNuevo"].forEach(id => $(id).addEventListener("click", () => detenerSonido("calamardo")));
  $("btnCerrar").addEventListener("click", () => { if (estado.fin) detenerSonido("calamardo"); });
  document.addEventListener("minijuego-abierto", () => { detenerSonido("calamardo"); const m = $("musicaFondo"); if (m) m.pause(); });
  document.addEventListener("minijuego-cerrado", () => { const m = $("musicaFondo"); if (m && !estado.fin) m.play().catch(() => {}); });
})();
