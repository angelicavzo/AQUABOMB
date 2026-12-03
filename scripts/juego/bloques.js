// ===== bloques.js =====  BLOQUES PARA INSERTAR EN EL EDITOR
// - "codigo" puede ser un texto (sirve para todos los módulos) o un objeto con una
//   versión por módulo: { numeros, cables, serial }. Así el bloque usa las variables
//   del módulo que se está resolviendo y no la solución de otro.
// - Lo que va entre « » es un espacio para completar: al insertar el bloque queda
//   seleccionado para que la persona escriba encima.
// - "¦" marca dónde queda el cursor después de insertar (si no hay espacio « » para completar).
// - Al insertar, cada línea nueva conserva la sangría de la línea donde está el cursor
//   (así un if dentro de un for queda bien sangrado).
// - "soloEn" limita el bloque a ciertos módulos.
// - "ayuda" es lo que aparece al pasar el mouse: solo dice para qué sirve.
const BLOQUES = {
  python: [
    { nombre: "for",
      codigo: { numeros: "for n in numeros:\n    ", cables: "for codigo, color in cables:\n    ", serial: "for c in serial:\n    " },
      ayuda: "Repite el código de adentro una vez por cada elemento de la lista." },
    { nombre: "if", codigo: "if «condicion»:\n    ",
      ayuda: "Ejecuta el código de adentro solo si la condición es verdadera." },
    { nombre: "else", codigo: "else:\n    ",
      ayuda: "Va después de un if: ejecuta el código cuando la condición no se cumple." },
    { nombre: "print",
      codigo: { numeros: "print(n)", cables: "print(codigo)", serial: "print(c)" },
      ayuda: "Muestra un valor en la consola." },
    { nombre: "sort", soloEn: ["numeros"], codigo: "numeros.sort()",
      ayuda: "Ordena los elementos de la lista." },
  ],
  c: [
    { nombre: "for", codigo: "for (int i = 0; i < total; i++) {\n    ¦\n}",
      ayuda: "Repite el código de adentro usando un contador, una vez por cada elemento." },
    { nombre: "if", codigo: "if («condicion») {\n    \n}",
      ayuda: "Ejecuta el código de adentro solo si la condición es verdadera." },
    { nombre: "else", codigo: "else {\n    ¦\n}",
      ayuda: "Va después de un if: ejecuta el código cuando la condición no se cumple." },
    { nombre: "printf",
      codigo: { numeros: "printf(\"%d \", numeros[i]);", cables: "printf(\"%d \", codigos[i]);", serial: "printf(\"%c\", serial[i]);" },
      ayuda: "Muestra un valor en la consola." },
    { nombre: "ordenar", soloEn: ["numeros"], codigo: "ordenar(numeros, total);",
      ayuda: "Ordena los elementos del arreglo." },
  ],
};