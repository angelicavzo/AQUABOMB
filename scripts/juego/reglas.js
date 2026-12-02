// ===== reglas.js =====  REGLAS DEL JUEGO (separadas del compilador)
// Para agregar una regla nueva: copia una, cambia id, consigna, esperado, ejemplo y trata.
// "trata" = de qué se trata el ejemplo y en qué se diferencia del reto (sale como comentario arriba del ejemplo).
// Fuente de azar de los retos. Modo solo: Math.random(). Modo sala: generador con semilla,
// para que todos los jugadores de la sala reciban exactamente la misma bomba.
// (Las animaciones usan Math.random() directamente y no tocan esta fuente.)
function mulberry32(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let fuenteAzar = Math.random;
function usarSemilla(semilla) { fuenteAzar = mulberry32(semilla); }
function usarAzar() { fuenteAzar = Math.random; }
const rnd = (a, b) => Math.floor(fuenteAzar() * (b - a + 1)) + a;
const elegir = arr => arr[rnd(0, arr.length - 1)];
const COLORES = ["rojo", "azul", "verde", "amarillo"];
const COLORES_CSS = { rojo: "#e53935", azul: "#1e88e5", verde: "#43a047", amarillo: "#fdd835" };
const CARACTERES = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-!#";
 
// Generadores de datos de cada módulo
const GENERADORES = {
  numeros: () => Array.from({ length: rnd(5, 6) }, () => rnd(1, 30)),
  cables: () => Array.from({ length: rnd(4, 5) }, () => ({ codigo: rnd(1, 9), color: elegir(COLORES) })),
  serial: () => Array.from({ length: rnd(6, 8) }, () => elegir(CARACTERES.split(""))).join(""),
};
const soloLetras = s => s.split("").filter(c => /[A-Za-z]/.test(c));
 
// filtro:true -> los datos deben tener al menos un elemento válido y uno que no cumpla
const REGLAS = {
  numeros: [
    { id: "N-1", trata: ["muestra los números IMPARES.", "Tu reto es parecido, pero pide los PARES."], filtro: true, consigna: "Muestra los números pares, en el orden en que aparecen.",
      consejos: ["Un número es par si n % 2 == 0.", "Imprime cada número que cumpla la condición."],
      pista: "Usa el operador % (residuo) y compáralo con 0.",
      esperado: d => d.filter(n => n % 2 === 0),
      ejemplo: { python: `numeros = [3, 8, 11, 7, 20]
for n in numeros:
    if n % 2 != 0:
        print(n)
# Salida: 3 11 7`, c: `int numeros[] = {3, 8, 11, 7, 20};
int total = 5;
for (int i = 0; i < total; i++) {
    if (numeros[i] % 2 != 0) printf("%d ", numeros[i]);
}
// Salida: 3 11 7` } },
    { id: "N-2", trata: ["ordena los números de MENOR a MAYOR.", "Tu reto pide lo contrario: de MAYOR a MENOR."], filtro: false, consigna: "Ordena los números de mayor a menor y muéstralos.",
      consejos: ["Python: lista.sort(reverse=True). C: ordenar_desc(lista, total).", "Después de ordenar, imprime la lista."],
      pista: "Tu ejemplo ordena de menor a mayor: cambia el sentido del orden.",
      esperado: d => [...d].sort((a, b) => b - a),
      ejemplo: { python: `numeros = [10, 3, 25, 7]
numeros.sort()
print(numeros)
# Salida: [3, 7, 10, 25]`, c: `int numeros[] = {10, 3, 25, 7};
int total = 4;
ordenar(numeros, total);
for (int i = 0; i < total; i++) printf("%d ", numeros[i]);
// Salida: 3 7 10 25` } },
    { id: "N-3", trata: ["muestra los menores que 20, de MAYOR a MENOR.", "Tu reto pide los mayores que 10, de MENOR a MAYOR."], filtro: true, consigna: "Muestra los números mayores que 10, ordenados de menor a mayor.",
      consejos: ["Primero ordena, luego recorre con un if.", "La condición es n > 10."],
      pista: "Ordena de menor a mayor y cambia la condición del if.",
      esperado: d => d.filter(n => n > 10).sort((a, b) => a - b),
      ejemplo: { python: `numeros = [24, 6, 13, 18, 2]
numeros.sort(reverse=True)
for n in numeros:
    if n < 20:
        print(n)
# Salida: 18 13 6 2`, c: `int numeros[] = {24, 6, 13, 18, 2};
int total = 5;
ordenar_desc(numeros, total);
for (int i = 0; i < total; i++) {
    if (numeros[i] < 20) printf("%d ", numeros[i]);
}
// Salida: 18 13 6 2` } },
  ],
  cables: [
    { id: "C-1", trata: ["muestra los códigos de los cables AMARILLOS.", "Tu reto pide los de otro color: mira la consigna."], filtro: true, consigna: "Muestra los códigos de los cables rojos.",
      consejos: ["Compara el color con un texto: color == \"rojo\".", "Imprime el código, no el color."],
      pista: "En el ejemplo cambia \"amarillo\" por el color pedido.",
      esperado: d => d.filter(c => c.color === "rojo").map(c => c.codigo),
      ejemplo: { python: `cables = [(3, "amarillo"), (5, "rojo"), (8, "amarillo")]
for codigo, color in cables:
    if color == "amarillo":
        print(codigo)
# Salida: 3 8`, c: `int codigos[] = {3, 5, 8};
char *colores[] = {"amarillo", "rojo", "amarillo"};
int total = 3;
for (int i = 0; i < total; i++) {
    if (strcmp(colores[i], "amarillo") == 0) printf("%d ", codigos[i]);
}
// Salida: 3 8` } },
    { id: "C-2", trata: ["muestra los cables que NO son VERDES.", "Tu reto pide los que NO son AZULES."], filtro: true, consigna: "Muestra los códigos de los cables que no son azules.",
      consejos: ["«No es» se escribe con !=.", "Imprime el código de cada cable que cumpla."],
      pista: "En el ejemplo cambia \"verde\" por \"azul\".",
      esperado: d => d.filter(c => c.color !== "azul").map(c => c.codigo),
      ejemplo: { python: `cables = [(2, "verde"), (4, "azul"), (7, "rojo")]
for codigo, color in cables:
    if color != "verde":
        print(codigo)
# Salida: 4 7`, c: `int codigos[] = {2, 4, 7};
char *colores[] = {"verde", "azul", "rojo"};
int total = 3;
for (int i = 0; i < total; i++) {
    if (strcmp(colores[i], "verde") != 0) printf("%d ", codigos[i]);
}
// Salida: 4 7` } },
    { id: "C-3", trata: ["muestra los cables ROJOS con código MENOR que 5.", "Tu reto pide los VERDES con código MAYOR que 5."], filtro: true, consigna: "Muestra los códigos de los cables verdes cuyo código sea mayor que 5.",
      consejos: ["Une dos condiciones con and (Python) o && (C).", "El código debe ser > 5."],
      pista: "El ejemplo usa \"rojo\" y < 5: cambia el color y el signo.",
      esperado: d => d.filter(c => c.color === "verde" && c.codigo > 5).map(c => c.codigo),
      ejemplo: { python: `cables = [(2, "rojo"), (4, "azul"), (6, "rojo"), (3, "rojo")]
for codigo, color in cables:
    if color == "rojo" and codigo < 5:
        print(codigo)
# Salida: 2 3`, c: `int codigos[] = {2, 4, 6, 3};
char *colores[] = {"rojo", "azul", "rojo", "rojo"};
int total = 4;
for (int i = 0; i < total; i++) {
    if (strcmp(colores[i], "rojo") == 0 && codigos[i] < 5) printf("%d ", codigos[i]);
}
// Salida: 2 3` } },
  ],
  serial: [
    { id: "S-1", trata: ["muestra solo los DÍGITOS del código.", "Tu reto pide solo las LETRAS."], filtro: true, consigna: "Muestra solo las letras del código, en el mismo orden.",
      consejos: ["Función útil: isalpha() en Python, isalpha(c) en C.", "Imprime cada carácter que sea letra."],
      pista: "El ejemplo usa isdigit: cambia por isalpha.",
      esperado: d => soloLetras(d).join(""),
      ejemplo: { python: `serial = "x4-k9!2"
for c in serial:
    if c.isdigit():
        print(c)
# Salida: 492`, c: `char serial[] = "x4-k9!2";
int total = 7;
for (int i = 0; i < total; i++) {
    if (isdigit(serial[i])) printf("%c", serial[i]);
}
// Salida: 492` } },
    { id: "S-2", trata: ["muestra solo las LETRAS del código.", "Tu reto pide solo los DÍGITOS."], filtro: true, consigna: "Muestra solo los dígitos del código, en el mismo orden.",
      consejos: ["Función útil: isdigit() en Python, isdigit(c) en C.", "Imprime cada carácter que sea dígito."],
      pista: "El ejemplo usa isalpha: cambia por isdigit.",
      esperado: d => d.split("").filter(c => /[0-9]/.test(c)).join(""),
      ejemplo: { python: `serial = "a1b#2C"
for c in serial:
    if c.isalpha():
        print(c)
# Salida: abC`, c: `char serial[] = "a1b#2C";
int total = 6;
for (int i = 0; i < total; i++) {
    if (isalpha(serial[i])) printf("%c", serial[i]);
}
// Salida: abC` } },
    { id: "S-3", trata: ["convierte las letras a MINÚSCULAS.", "Tu reto pide MAYÚSCULAS."], filtro: true, consigna: "Muestra solo las letras, convertidas a mayúsculas.",
      consejos: ["Funciones útiles: isalpha() y upper() en Python; isalpha(c) y toupper(c) en C.", "Imprime la letra ya convertida."],
      pista: "El ejemplo convierte a minúsculas: cambia lower por upper.",
      valido: d => /[a-z]/.test(d),
      esperado: d => soloLetras(d).join("").toUpperCase(),
      ejemplo: { python: `serial = "AB-3cD"
for c in serial:
    if c.isalpha():
        print(c.lower())
# Salida: abcd`, c: `char serial[] = "AB-3cD";
int total = 6;
for (int i = 0; i < total; i++) {
    if (isalpha(serial[i])) printf("%c", tolower(serial[i]));
}
// Salida: abcd` } },
  ],
};