// ===== extras.js =====  Calamardo (últimos 5 s), botón JUEGO y video al ganar.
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

  // 2) Botón JUEGO (a la izquierda de la X) y video + botón JUEGO central al ganar
  const video = document.createElement("video");
  video.id = "videoGanaste"; video.controls = true; video.playsInline = true; video.className = "oculto";
  const btnFin = document.createElement("button");
  btnFin.id = "btnJuegoFin"; btnFin.textContent = "JUEGO"; btnFin.className = "oculto";
  const btnTop = document.createElement("button");
  btnTop.id = "btnJuego"; btnTop.textContent = "JUEGO";
  $("btnCerrar").parentNode.insertBefore(btnTop, $("btnCerrar"));
  const tarjeta = document.querySelector("#fin .tarjeta");
  tarjeta.insertBefore(video, $("textoFin").nextSibling);
  tarjeta.insertBefore(btnFin, $("nuevaPartida"));
  btnTop.onclick = btnFin.onclick = abrirMinijuego;

  video.addEventListener("loadedmetadata", () => { video.currentTime = VIDEO.inicio; });
  video.addEventListener("timeupdate", () => { if (VIDEO.fin > 0 && video.currentTime >= VIDEO.fin) video.pause(); });
  window.terminar = function (gano) {
    terminarOriginal(gano);
    video.classList.toggle("oculto", !gano); btnFin.classList.toggle("oculto", !gano);
    if (gano) { detenerSonido("calamardo"); video.src = VIDEO.archivo; video.volume = VIDEO.volumen; video.play().catch(() => {}); }
    else video.pause();
  };

  // 3) Limpieza al salir / nueva partida / abrir el juego
  $("nuevaPartida").addEventListener("click", () => { detenerSonido("calamardo"); video.pause(); });
  $("btnCerrar").addEventListener("click", () => { if (estado.fin) { detenerSonido("calamardo"); video.pause(); } });
  document.addEventListener("minijuego-abierto", () => { detenerSonido("calamardo"); video.pause(); const m = $("musicaFondo"); if (m) m.pause(); });
  document.addEventListener("minijuego-cerrado", () => { const m = $("musicaFondo"); if (m && !estado.fin) m.play().catch(() => {}); });
})();
