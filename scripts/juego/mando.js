// ===== mando.js ===== Control combinado de Gamepad + Teclado
(function () {
  let ultimoEstadoSalto = false;
  let ultimoEstadoDisparo = false;

  // Constantes de ejes y botones
  const EJE_IZQ_Y = 1;      // Stick izquierdo (Arriba/Abajo)
  const EJE_DER_X = 2;      // Stick derecho (Izquierda/Derecha)
  const BTN_A = 0;          // Botón A (Cruz en PlayStation)
  const BTN_RB = 5;         // Botón R (Right Bumper)
  const EJE_RT = 5;         // Gatillo R (Right Trigger)
  
  const UMBRAL_EJE = 0.40;  
  const UMBRAL_GATILLO = 0.5; 

  // --- SISTEMA PARA ESCUCHAR EL TECLADO ---
  // Guardamos el estado del teclado aquí para no pisarlo con el mando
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

    // Si no hay mando o el minijuego no está abierto, limpiamos teclas y salimos
    if (!gp || typeof minijuegoActivo !== 'function' || !minijuegoActivo()) {
      if (typeof J !== 'undefined' && J.teclas) {
        // Restauramos el estado real del teclado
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

    // ==========================================
    // 1. STICK DERECHO + TECLADO (Mover Izquierda / Derecha)
    // ==========================================
    const rx = gp.axes[EJE_DER_X] || 0; 
    
    const padLeft = rx < -UMBRAL_EJE;
    const padRight = rx > UMBRAL_EJE;

    J.teclas.ArrowLeft = teclado.ArrowLeft || padLeft;
    J.teclas.ArrowRight = teclado.ArrowRight || padRight;

    // ==========================================
    // 2. STICK IZQUIERDO + TECLADO (Subir / Bajar Escaleras)
    // ==========================================
    const ly = gp.axes[EJE_IZQ_Y] || 0;
    const padUp = ly < -UMBRAL_EJE;
    const padDown = ly > UMBRAL_EJE;

    J.teclas.ArrowUp = teclado.ArrowUp || padUp;
    J.teclas.ArrowDown = teclado.ArrowDown || padDown;

    // ==========================================
    // 3. SALTAR: Botón A (BTN_A = 0)
    // ==========================================
    const btnA = gp.buttons[BTN_A] && gp.buttons[BTN_A].pressed;
    
    if (btnA) { 
      if (!ultimoEstadoSalto) {
        if (typeof saltar === 'function') saltar();
        ultimoEstadoSalto = true;
      }
    } else {
      ultimoEstadoSalto = false;
    }

    // ==========================================
    // 4. DISPARAR: Gatillo RT (Eje 5) o Botón RB (Botón 5)
    // ==========================================
    const rtPresionado = (gp.axes[EJE_RT] < -UMBRAL_GATILLO) || (gp.axes[EJE_RT] > UMBRAL_GATILLO);
    const rbPresionado = gp.buttons[BTN_RB] && gp.buttons[BTN_RB].pressed;
    
    const btnDisparo = rtPresionado || rbPresionado;

    if (btnDisparo) {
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