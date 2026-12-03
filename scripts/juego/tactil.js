// ===== tactil.js =====  CONTROLES TÁCTILES DEL MINIJUEGO (celular y tablet)
// No cambia minijuego.js ni mando.js: cada botón simula la tecla que ellos ya entienden
// (flechas, ESPACIO para saltar, Z para disparar, ENTER para continuar los mensajes).
// Solo se ven en pantallas táctiles (responsive.css, @media (pointer: coarse)).
(function () {
  const BOTONES = [
    { grupo: "cruz", tecla: "ArrowUp", texto: "▲" },
    { grupo: "cruz", tecla: "ArrowLeft", texto: "◀" },
    { grupo: "cruz", tecla: "ArrowDown", texto: "▼" },
    { grupo: "cruz", tecla: "ArrowRight", texto: "▶" },
    { grupo: "acciones", tecla: "KeyZ", texto: "DISPARAR" },
    { grupo: "acciones", tecla: "Space", texto: "SALTAR" },
    { grupo: "acciones", tecla: "Enter", texto: "OK", clase: "secundario" },
  ];
  const simular = (tipo, tecla) => window.dispatchEvent(new KeyboardEvent(tipo, { code: tecla, key: tecla === "Space" ? " " : tecla, bubbles: true }));

  function crearControles() {
    const caja = document.getElementById("cajaJuego");
    if (!caja || document.getElementById("controlesTactiles")) return;
    const zona = document.createElement("div");
    zona.id = "controlesTactiles";
    zona.innerHTML = ["cruz", "acciones"].map(g => `<div class="grupoTactil ${g}">` +
      BOTONES.filter(b => b.grupo === g).map(b => `<button class="botonTactil ${b.clase || ""}" data-tecla="${b.tecla}" aria-label="${b.texto}">${b.texto}</button>`).join("") +
      "</div>").join("");
    caja.appendChild(zona);
    zona.querySelectorAll("[data-tecla]").forEach(boton => {
      const tecla = boton.dataset.tecla;
      const soltar = () => { if (!boton.classList.contains("pulsado")) return; boton.classList.remove("pulsado"); simular("keyup", tecla); };
      boton.addEventListener("pointerdown", e => {
        e.preventDefault(); boton.setPointerCapture(e.pointerId);
        boton.classList.add("pulsado"); simular("keydown", tecla);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => boton.addEventListener(ev, soltar));
      boton.addEventListener("contextmenu", e => e.preventDefault());   // mantener pulsado no abre el menú
    });
  }

  document.addEventListener("minijuego-abierto", crearControles);
  // Al cerrar el minijuego se sueltan todas las teclas, por si un dedo quedó encima
  document.addEventListener("minijuego-cerrado", () => {
    document.querySelectorAll("#controlesTactiles .pulsado").forEach(b => { b.classList.remove("pulsado"); simular("keyup", b.dataset.tecla); });
  });
})();
