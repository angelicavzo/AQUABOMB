// ===== personajes.js =====  PERSONAJES QUE PUEDE ELEGIR CADA JUGADOR EN UNA SALA
// Para agregar uno: pon su ícono cuadrado y sin fondo en assets/personajes/ (ver generar_iconos.py)
// y agrega una línea aquí. En Firebase solo se guarda el id.
const PERSONAJES = [
  { id: "bob_esponja",    nombre: "Bob Esponja",   imagen: "assets/personajes/bob_esponja.png" },
  { id: "plankton",       nombre: "Plankton",      imagen: "assets/personajes/plankton.png" },
  { id: "karen",          nombre: "Karen",         imagen: "assets/personajes/karen.png" },
  { id: "robot_secuaz_1", nombre: "Robot secuaz 1", imagen: "assets/personajes/robot_secuaz_1.png" },
  { id: "robot_secuaz_2", nombre: "Robot secuaz 2", imagen: "assets/personajes/robot_secuaz_2.png" },
  { id: "alix",           nombre: "Alix",          imagen: "assets/personajes/alix.png" },
];

// Devuelve el personaje con ese id (o el primero si no existe, por si alguien borró uno de la lista)
function buscarPersonaje(id) {
  return PERSONAJES.find(p => p.id === id) || PERSONAJES[0];
}
