// ===== mando.js ===== Control fluido definitivo (Stick Izquierdo)
(function () {
  let ultimoEstadoSalto = false;
  let ultimoEstadoDisparo = false;

  // Umbral de sensibilidad
  const UMBRAL_EJE = 0.40; 

  // --- SISTEMA PARA ESCUCHAR EL TECLADO ---
  const teclado = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false };

  window.addEventListener('keydown', (e) => {
    if (e.code in teclado) teclado[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code in teclado) teclado[e.code] = false;
  });

  function actualizarMando() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[0]; 

    // Si no hay mando o el juego no está abierto, limpiamos y salimos
    if (!gp || typeof minijuegoActivo !== 'function' || !minijuegoActivo()) {
      if (typeof J !== 'undefined' && J.teclas) {
        J.teclas.ArrowLeft = teclado.ArrowLeft;
        J.teclas.ArrowRight = teclado.ArrowRight;
        J.teclas.ArrowUp = teclado.ArrowUp;
        J.teclas.ArrowDown = teclado.ArrowDown;
      }
      requestAnimationFrame(actualizarMando);
      return;
    }

    if (typeof J === 'undefined' || !J.teclas) {
      requestAnimationFrame(actualizarMando);
      return;
    }

    // Leer SOLO el Stick Izquierdo (Eje 0 = X, Eje 1 = Y)
    const ax0 = gp.axes[0] || 0; 
    const ax1 = gp.axes[1] || 0; 

    // ==========================================
    // 1. MOVER IZQUIERDA / DERECHA (Stick Izquierdo X)
    // ==========================================
    const moverIzq = ax0 < -UMBRAL_EJE;
    const moverDer = ax0 > UMBRAL_EJE;

    J.teclas.ArrowLeft = teclado.ArrowLeft || moverIzq;
    J.teclas.ArrowRight = teclado.ArrowRight || moverDer;

    // ==========================================
    // 2. SUBIR / BAJAR ESCALERAS (Stick Izquierdo Y) - FLUIDO
    // ==========================================
    if (ax1 < -UMBRAL_EJE) { // Stick hacia ARRIBA
      J.teclas.ArrowUp = true;
      J.teclas.ArrowDown = false;
      // Forzamos al juego a olvidar que ya subió un piso para que sea continuo
      if (J.P) J.P.alto = 0; 
    } else if (ax1 > UMBRAL_EJE) { // Stick hacia ABAJO
      J.teclas.ArrowDown = true;
      J.teclas.ArrowUp = false;
      // Forzamos al juego a olvidar que ya bajó un piso para que sea continuo
      if (J.P) J.P.alto = 0; 
    } else {
      // Si el stick está en el centro, devolvemos el control al teclado
      J.teclas.ArrowUp = teclado.ArrowUp;
      J.teclas.ArrowDown = teclado.ArrowDown;
    }

    // ==========================================
    // 3. SALTAR (Botón A)
    // ==========================================
    const btnA = (gp.buttons[0] && gp.buttons[0].pressed);
    if (btnA) { 
      if (!ultimoEstadoSalto) {
        if (typeof saltar === 'function') saltar();
        ultimoEstadoSalto = true;
      }
    } else {
      ultimoEstadoSalto = false;
    }

    // ==========================================
    // 4. DISPARAR (Botones 5, 6, 7 o 9)
    // ==========================================
    const rbPresionado = 
      (gp.buttons[5] && gp.buttons[5].pressed) || 
      (gp.buttons[6] && gp.buttons[6].pressed) || 
      (gp.buttons[7] && gp.buttons[7].pressed) || 
      (gp.buttons[9] && gp.buttons[9].pressed);

    if (rbPresionado) {
      if (!ultimoEstadoDisparo) {
        if (typeof disparar === 'function') disparar();
        ultimoEstadoDisparo = true;
      }
    } else {
      ultimoEstadoDisparo = false;
    }

    requestAnimationFrame(actualizarMando);
  }

  // Iniciar el bucle
  requestAnimationFrame(actualizarMando);
})();