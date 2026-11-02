// ===== bloques.js =====  BLOQUES PARA ARRASTRAR (se sueltan dentro del editor)
const BLOQUES = {
  python: [
    { nombre: "for", codigo: "for n in numeros:\n    " },
    { nombre: "if", codigo: "if n % 2 == 0:\n    " },
    { nombre: "else", codigo: "else:\n    " },
    { nombre: "print", codigo: "print(n)" },
    { nombre: "sort", codigo: "numeros.sort()" },
    { nombre: "append", codigo: "resultado.append(n)" },
  ],
  c: [
    { nombre: "for", codigo: "for (int i = 0; i < total; i++) {\n    \n}" },
    { nombre: "if", codigo: "if (numeros[i] % 2 == 0) {\n    \n}" },
    { nombre: "else", codigo: "else {\n    \n}" },
    { nombre: "printf", codigo: "printf(\"%d \", numeros[i]);" },
    { nombre: "ordenar", codigo: "ordenar(numeros, total);" },
  ],
};