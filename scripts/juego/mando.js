// ===== mando.js ===== Control de Gamepad mapeado según mando.py
(function () {
  let ultimoEstadoSalto = false;
  let ultimoEstadoDisparo = false;

  // Constantes de ejes y botones (basados en tu mando.py)
  const EJE_IZQ_Y = 1;      // Eje Y del joystick izquierdo (Arriba/Abajo)
  const EJE_DER_X = 2;      // Eje X del joystick derecho (Izquierda/Derecha)
  
  const BTN_RB = 5;         // Botón R (Right Bumper)
  const EJE_RT = 5;         // Gatillo R (Right Trigger)
  
  const UMBRAL_EJE = 0.30;  // Zona muerta para joysticks
  const UMBRAL_GATILLO = 0.5; // Zona muerta para gatillos

  function actualizarMando() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[0]; 

    // Si no hay mando o el minijuego no está abierto, limpiamos teclas y salimos
    if (!gp || typeof minijuegoActivo !== 'function' || !minijuegoActivo()) {
      if (typeof J !== 'undefined' && J.teclas) {
        J.teclas.ArrowLeft = false;
        J.teclas.ArrowRight = false;
        J.teclas.ArrowUp = false;
        J.teclas.ArrowDown = false;
      }
      requestAnimationFrame(actualizarMando);
      return;
    }

    if (typeof J === 'undefined' || !J.teclas) {
      requestAnimationFrame(actualizarMando);
      return;
    }

    // ==========================================
    // 1. STICK DERECHO: Mover Izquierda / Derecha (EJE_DER_X = 2)
    // ==========================================
    const rx = gp.axes[EJE_DER_X] || 0; 

    if (rx > UMBRAL_EJE) {
      J.teclas.ArrowRight = true;
      J.teclas.ArrowLeft = false;
    } else if (rx < -UMBRAL_EJE) {
      J.teclas.ArrowLeft = true;
      J.teclas.ArrowRight = false;
    } else {
      J.teclas.ArrowLeft = false;
      J.teclas.ArrowRight = false;
    }

    // ==========================================
    // 2. STICK IZQUIERDO: Arriba (Salta) / Abajo (Baja) (EJE_IZQ_Y = 1)
    // ==========================================
    const ly = gp.axes[EJE_IZQ_Y] || 0;
    
    // Stick Izquierdo hacia ARRIBA
    if (ly < -UMBRAL_EJE) { 
      if (!ultimoEstadoSalto) {
        if (typeof saltar === 'function') saltar();
        ultimoEstadoSalto = true;
      }
      J.teclas.ArrowUp = true; // Para subir escaleras
    } else {
      ultimoEstadoSalto = false;
      J.teclas.ArrowUp = false;
    }

    // Stick Izquierdo hacia ABAJO
    if (ly > UMBRAL_EJE) { 
      J.teclas.ArrowDown = true; // Para bajar escaleras
    } else {
      J.teclas.ArrowDown = false;
    }

    // ==========================================
    // 3. DISPARAR: Botón R / Gatillo R (BTN_RB = 5, EJE_RT = 5)
    // ==========================================
    // En navegadores el gatillo RT suele ir de -1 a 1 o 0 a 1, dependiendo del mando.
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

  // Iniciar el bucle de escucha del mando
  requestAnimationFrame(actualizarMando);

  // Avisar en consola cuando se conecta/desconecta
  window.addEventListener("gamepadconnected", (e) => {
    console.log("🎮 Mando conectado:", e.gamepad.id);
  });
  
  window.addEventListener("gamepaddisconnected", (e) => {
    console.log("🎮 Mando desconectado:", e.gamepad.id);
  });
})();