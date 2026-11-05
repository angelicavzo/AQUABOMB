/* ============================================
   SPLASH DE INICIO — play.js
   Crea la pantalla, arranca la música y gestiona el botón Salir.
   ============================================ */
(function () {
  'use strict';

  function crearSplash() {
    if (document.getElementById('pantallaInicio')) return;
    if (!document.body) return;

    const splash = document.createElement('div');
    splash.id = 'pantallaInicio';
    splash.innerHTML =
      '<button id="btnPlaySplash" aria-label="Iniciar juego" title="Iniciar juego">' +
        '<img src="assets/play.png" alt="Play">' +
      '</button>';

    document.body.insertBefore(splash, document.body.firstChild);

    const btnPlay = document.getElementById('btnPlaySplash');
    if (!btnPlay) return;

    btnPlay.addEventListener('click', function () {
      // 1) Arrancar la música (el clic permite el autoplay)
      const musica = document.getElementById('musicaFondo');
      if (musica) {
        musica.volume = 0.90;
        musica.currentTime = 0;
        musica.play().catch(function (e) {
          console.log('No se pudo reproducir la música:', e);
        });
      }

      // 2) Ocultar el splash (sin quitarlo del DOM, así se puede volver a mostrar)
      splash.classList.add('splashOculto');
    });
  }

  crearSplash();
  if (!document.getElementById('pantallaInicio')) {
    document.addEventListener('DOMContentLoaded', crearSplash);
  }

  /* ============================================
     BOTÓN SALIR (btnCerrar)
     → NO recarga la página: pausa música y vuelve a mostrar el splash
     ============================================ */
  document.addEventListener('DOMContentLoaded', function () {
    const btnCerrar = document.getElementById('btnCerrar');
    if (!btnCerrar) return;

    btnCerrar.addEventListener('click', function () {
      // 1) Pausar la música
      const musica = document.getElementById('musicaFondo');
      if (musica) {
        musica.pause();
        musica.currentTime = 0;
      }

      // 2) Volver a mostrar el splash de play
      const splash = document.getElementById('pantallaInicio');
      if (splash) {
        splash.classList.remove('splashOculto');
      }
    });
  });
})();