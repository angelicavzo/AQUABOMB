// ===== mando.js ===== Control definitivo con debug en pantalla
(function () {
  let ultimoEstadoSalto = false;
  let ultimoEstadoDisparo = false;
  let cooldownUp = 0;
  let cooldownDown = 0;

  // Bajamos un poco el umbral por si tu mando no llega al 100% de inclinación
  const UMBRAL_EJE = 0.30; 

  // --- SISTEMA PARA ESCUCHAR EL TECLADO ---
  const teclado = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false };

  window.addEventListener('keydown', (e) => {
    if (e.code in teclado) teclado[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code in teclado) teclado[e.code] = false;
  });

  // --- CREAR CUADRO DE DEBUG VISUAL ---
  let debugBox = null;
  function crearDebugBox() {
    if (debugBox) return;
    debugBox = document.createElement("div");
    debugBox.style.cssText = "position:absolute; top:10px; left:10px; background:rgba(0,0,0,0.8); color:#00ff00; padding:10px; font-family:monospace; font-size:14px; pointer-events:none; z-index:99999; display:none; border:2px solid #00ff00; border-radius:5px;";
    const caja = document.getElementById("cajaJuego") || document.body;
    caja.appendChild(debugBox);
  }

  function actualizarMando() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[0]; 

    // Si no hay mando o el juego no está abierto, limpiamos y ocultamos debug
    if (!gp || typeof minijuegoActivo !== 'function' || !minijuegoActivo()) {
      if (typeof J !== 'undefined' && J.teclas) {
        J.teclas.ArrowLeft = teclado.ArrowLeft;
        J.teclas.ArrowRight = teclado.ArrowRight;
        J.teclas.ArrowUp = teclado.ArrowUp;
        J.teclas.ArrowDown = teclado.ArrowDown;
      }
      if (debugBox) debugBox.style.display = "none";
      requestAnimationFrame(actualizarMando);
      return;
    }

    if (typeof J === 'undefined' || !J.teclas) {
      requestAnimationFrame(actualizarMando);
      return;
    }

    // Mostrar cartel de debug
    crearDebugBox();
    if (debugBox) {
      debugBox.style.display = "block";
      let txt = `Ejes: E0:${(gp.axes[0]||0).toFixed(2)} E1:${(gp.axes[1]||0).toFixed(2)} E2:${(gp.axes[2]||0).toFixed(2)} E3:${(gp.axes[3]||0).toFixed(2)}<br>`;
      txt += `Botones: `;
      gp.buttons.forEach((b, i) => { if (b.pressed) txt += `${i} `; });
      debugBox.innerHTML = txt;
    }

    // ==========================================
    // 1. MOVER IZQUIERDA / DERECHA (Stick Izquierdo / Eje 0)
    // ==========================================
    // Probamos el Eje 0. Si está quieto pero el Eje 2 se mueve, usamos el Eje 2.
    let lx = gp.axes[0] || 0;
    if (Math.abs(lx) < 0.1 && Math.abs(gp.axes[2]||0) > 0.1) lx = gp.axes[2]; 

    const moverIzq = lx < -UMBRAL_EJE;
    const moverDer = lx > UMBRAL_EJE;

    J.teclas.ArrowLeft = teclado.ArrowLeft || moverIzq;
    J.teclas.ArrowRight = teclado.ArrowRight || moverDer;

    // ==========================================
    // 2. SUBIR / BAJAR (Stick Derecho / Eje 3) con Auto-Tap
    // ==========================================
    // Probamos el Eje 3. Si está quieto pero el Eje 1 se mueve, usamos el Eje 1.
    let ly = gp.axes[3] || 0;
    if (Math.abs(ly) < 0.1 && Math.abs(gp.axes[1]||0) > 0.1) ly = gp.axes[1];

    if (ly < -UMBRAL_EJE) { // Stick hacia ARRIBA
      if (cooldownUp <= 0) {
        J.teclas.ArrowUp = true;
        J.teclas.ArrowDown = false;
        cooldownUp = 10; // 10 frames presionado
      } else {
        J.teclas.ArrowUp = false; // Suelta la tecla para permitir subir otro piso
        J.teclas.ArrowDown = false;
        cooldownUp--;
      }
      cooldownDown = 0;
    } else if (ly > UMBRAL_EJE) { // Stick hacia ABAJO
      if (cooldownDown <= 0) {
        J.teclas.ArrowDown = true;
        J.teclas.ArrowUp = false;
        cooldownDown = 10;
      } else {
        J.teclas.ArrowDown = false;
        J.teclas.ArrowUp = false;
        cooldownDown--;
      }
      cooldownUp = 0;
    } else {
      J.teclas.ArrowUp = teclado.ArrowUp;
      J.teclas.ArrowDown = teclado.ArrowDown;
      cooldownUp = 0;
      cooldownDown = 0;
    }

    // ==========================================
    // 3. SALTAR (Botones 0 o 1)
    // ==========================================
    const btnA = (gp.buttons[0] && gp.buttons[0].pressed) || (gp.buttons[1] && gp.buttons[1].pressed);
    if (btnA) { 
      if (!ultimoEstadoSalto) {
        if (typeof saltar === 'function') saltar();
        ultimoEstadoSalto = true;
      }
    } else {
      ultimoEstadoSalto = false;
    }

    // ==========================================
    // 4. DISPARAR (Prueba todos los botones del RB)
    // ==========================================
    const rbPresionado = 
      (gp.buttons[5] && gp.buttons[5].pressed) || // RB estándar
      (gp.buttons[6] && gp.buttons[6].pressed) || // A veces RB en otros mandos
      (gp.buttons[7] && gp.buttons[7].pressed) || // RT a veces se mapea aquí
      (gp.buttons[9] && gp.buttons[9].pressed);   // Otro mapeo común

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