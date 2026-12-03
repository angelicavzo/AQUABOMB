# Aqua Bomb (BOMB DEFUSE)

## Contexto del proyecto

Videojuego educativo para la materia de Autómatas (Universidad Libre Seccional Cúcuta). El jugador desactiva una bomba escribiendo programas cortos en Python o C. La bomba tiene tres módulos (Números, Cables y Código serial), cada uno con 120 segundos (360 en total), y se resuelven con programas de dos a cuatro líneas apoyándose en un ejemplo parecido. Está pensado para principiantes: no hay modos ni niveles de dificultad.

El núcleo es un compilador propio escrito en JavaScript que corre en el navegador: lexer basado en autómatas finitos, parser que construye el árbol, análisis semántico con tabla de símbolos, generador de código de tres direcciones y máquina virtual.

- Personaje guía: Alix, un ajolote. Estética marina.
- Hay assets de personajes de Bob Esponja en `assets/juego/` y `nueva_imagen/`.
- Equipo: Angélica hace el front-end (HTML/CSS) y su compañera el back-end.

## Estructura actual

- `index.html`: carga todos los scripts con `<script>` clásicos (sin módulos ni bundler). Al final tiene un script inline que controla la música.
- `play.js` / `play.css`: pantalla de inicio (splash) con botón PLAY.
- `estilos.css`: estilos generales.
- `sala.css`: pantallas del modo sala y del panel del profe. `responsive.css`: celular y tablet (una columna con scroll si el ancho es ≤ 900 px o el alto ≤ 560 px); va siempre de último. `scripts/juego/tactil.js`: botones táctiles del minijuego (simulan las teclas).
- `scripts/sala/` y `admin.html`: modo sala y panel del profe (ver abajo). `scripts/sala/presentacion.js`: podio con suspenso en pantalla completa (botón **Presentar podio** del panel) para proyectar en el salón. En la sala de espera el jugador puede cambiar su personaje hasta que el profe inicie. Admins actuales en `admins/`: Angélica, su compañera y leidy200677@gmail.com.
- `scripts/compilador/`: `errores.js`, `lexer.js`, `parser.js`, `semantico.js`, `generador.js`, `vm.js`, `compilador.js` (función `compilar(codigo, lenguaje)`) y `correr(r)` en la VM.
- `scripts/juego/`:
  - `juego.js`: flujo de la partida (estado, fases INICIO / EN_JUEGO / VICTORIA / DERROTA, relojes, `iniciar(lenguaje)`, `terminar(gano)`, `ejecutarCodigo()`, botones).
  - `reglas.js`: retos de cada módulo. Líneas 4-5 definen `rnd` y `elegir` con `Math.random()`.
  - `datos.js`: `elegirRegla`, `generarDatos`, `textoInicial`. Usa `reglasPrevias` para no repetir la regla de la partida anterior.
  - `verificador.js`, `bloques.js`, `sonidos.js`, `minijuego.js`, `mando.js`, `extras.js`, `celebracion.js`, `derrota.js`, `lottie_zip.js` y copias JS de los `.lottie`.
  - `limpiar_fondos.py`: quita fondos de imágenes con `rembg` (entrada `assets/juego/`, salida `assets/juego/nueva_imagen/`).
- `assets/`: imágenes, `.lottie`, música.

## Entorno de trabajo

- Windows, Visual Studio Code con la extensión de Claude Code.
- Angélica usa un entorno virtual de Python en la carpeta `venv`. El juego (HTML/CSS/JS) no lo necesita; solo sirve para scripts de Python como `limpiar_fondos.py`.
  - Para correr Python, usar siempre el del entorno: `venv\Scripts\python.exe` (o activarlo con `venv\Scripts\activate`).
  - Instalar paquetes de Python solo dentro del `venv`, nunca de forma global.
  - No modificar ni borrar la carpeta `venv`, y nunca incluirla en el hosting ni en Git.
- Angélica quiere que Claude haga la mayor parte del trabajo, incluida la configuración de Firebase. Ella solo acepta permisos y los inicios de sesión de Google. Cuando un paso requiera que ella haga algo (iniciar sesión, un clic en la consola web), pedírselo con instrucciones exactas y cortas.

## Reglas para trabajar en este proyecto

- Todo en español: textos de la interfaz, comentarios y nombres de variables y funciones, siguiendo el estilo del código actual.
- JavaScript plano, sin frameworks ni bundlers. Los archivos nuevos se cargan con `<script>` en `index.html`, como los existentes.
- No romper lo que ya funciona: compilador, verificación, relojes, celebración, derrota, minijuego, música y animaciones Lottie.
- El modo solo tiene que seguir funcionando sin internet y aunque Firebase no esté configurado.
- Mantener la estética marina y reutilizar los estilos existentes en las pantallas nuevas.
- Antes de un cambio grande, explicar el plan en pocas líneas y luego hacerlo.

## Funcionalidad nueva: salas con ranking por grupo

Objetivo: presentar el juego a un grupo de estudiantes. Cada uno, en su PC y con internet, entra a una sala con un código de 5 letras, escribe su nombre y elige un personaje. El equipo (admin) inicia la partida para todos y ve un ranking en vivo. Luego llega otro grupo con otra sala, y al final se comparan los grupos.

### 1. Dos modos en la pantalla de inicio

Después del PLAY aparece **¿Quién eres?**: **Invitado** (va a elegir modo) o **Profe (admin)** (abre `admin.html`, que tiene un botón para volver al juego). Así todo entra por un solo link. Decisión de Angélica (2026-12-02).

Como invitado:

- **Jugar solo**: igual que hoy. Retos al azar (`Math.random()`), puede repetir cuantas veces quiera, no se conecta a internet ni entra a ningún ranking. Opcional: guardar su mejor marca en `localStorage`.
- **Entrar a sala**: pide código, nombre y personaje. Ver los puntos siguientes.

### 2. Entrar a una sala (jugador)

1. Pantalla con: código de sala (5 letras, convertir a mayúsculas), nombre (recortar espacios, máximo 20 caracteres, no vacío) y selector de personaje.
2. Validar que la sala exista y esté en estado `espera`. Si no existe, o ya empezó o está cerrada, mostrar un mensaje claro.
3. Sala de espera: muestra el nombre del grupo y la lista de jugadores conectados con su personaje. El mensaje dice que se espera a que el profe inicie.
4. Cuando el admin inicia (estado `jugando`), la partida arranca automáticamente con el lenguaje de la sala. En modo sala el jugador no elige lenguaje.
5. Guardar el id del jugador y el código en `localStorage` para poder reconectarse si recarga la página.

### 3. Personajes (perfil)

- Definirlos en un archivo propio, por ejemplo `scripts/sala/personajes.js`, como una lista `{ id, nombre, imagen }` fácil de ampliar.
- Iniciales, con los assets que ya existen: `bob_esponja` (usar una pose de `bod_esponja_quieto_*`), `plankton`, `karen`, `robot_secuaz_1`, `robot_secuaz_2` y `alix` (`assets/alix.png`).
- Los íconos deben ser cuadrados y con fondo transparente. Si hace falta, generar las versiones sin fondo con `limpiar_fondos.py` y recortarlas.
- Se permite que varios jugadores elijan el mismo personaje.
- En Firebase solo se guarda el `id` del personaje, no la imagen.
- El personaje aparece en la sala de espera, en el ranking en vivo y en el podio final.

### 4. Mismos retos para toda la sala (semilla)

Para que el ranking sea justo, todos los jugadores de una sala deben recibir exactamente la misma bomba (mismas reglas y mismos datos).

- Cada sala tiene un campo `semilla` (número entero aleatorio) que se crea junto con la sala.
- En `reglas.js`, `rnd` debe usar un generador pseudoaleatorio con semilla (por ejemplo `mulberry32`) cuando el juego está en modo sala, y seguir con `Math.random()` en modo solo.
- Al iniciar una partida de sala, reiniciar el generador con la semilla y vaciar `reglasPrevias`. Si no se vacía, un jugador que antes jugó en modo solo recibiría otras reglas.
- Verificar que todas las llamadas a `rnd` durante `iniciar()` ocurran siempre en el mismo orden. Las animaciones usan `Math.random()` directamente y no afectan los retos.
- Probarlo abriendo dos pestañas en la misma sala: deben ver los mismos números, cables y serial.

### 5. Métricas de cada partida

- **errores**: cada vez que se presiona Ejecutar y sale mal, ya sea error de compilación, error de ejecución o resultado distinto al esperado. En `ejecutarCodigo()`, contar dentro de `fallo()` y en el caso `!v.ok`.
- **pistas**: total de veces que se usó el botón Pista en toda la partida. Hoy `estado.pistas` se reinicia en cada módulo, así que hace falta un contador total aparte.
- **tiempoUsado**: `TIEMPO_TOTAL_SEGUNDOS - estado.tTotal` al terminar.
- **modulos**: cantidad de módulos resueltos (0 a 3).
- Enviar el progreso a Firebase cada vez que se resuelve un módulo y el resultado final dentro de `terminar(gano)`.

### 6. Cálculo del ranking

Criterio estilo competencias de programación (ICPC):

1. Más módulos resueltos primero (3 > 2 > 1 > 0). Quien desactiva la bomba siempre queda por encima de quien no.
2. Si empatan en módulos, gana el menor **tiempo final**:
   `tiempoFinal = tiempoUsado + PENALIZACION_ERROR * errores + PENALIZACION_PISTA * pistas`
   con `PENALIZACION_ERROR = 20` y `PENALIZACION_PISTA = 10` segundos, definidas como constantes fáciles de cambiar.
3. Si sigue el empate, gana quien terminó primero (marca de tiempo).

En la tabla se muestran por separado módulos, tiempo usado, errores, pistas y tiempo final.

### 7. Una sola partida por jugador en modo sala

- En modo sala, "Jugar de nuevo" no se muestra o no cuenta. Solo vale la primera partida.
- Al terminar, el jugador ve su puesto en el ranking de la sala y un botón para volver al inicio.

### 8. Panel de administrador (`admin.html`)

Es una página aparte del mismo sitio. Se entra desde el botón **Profe (admin)** del juego (o directo con `.../admin.html`).

- **Crear sala**: nombre del grupo (por ejemplo "Grupo 1 - Ing. Sistemas") y lenguaje (Python o C). Genera un código de 5 letras único (comprobar que no exista) usando un alfabeto sin I ni O, para que no se confundan con 1 y 0. También genera la semilla.
- Muestra el código en grande para proyectarlo.
- Lista en vivo de jugadores con su personaje, con opción de expulsar a uno.
- Botón **Iniciar**: cambia el estado a `jugando` y guarda la hora de inicio.
- **Ranking en vivo**: progreso de cada jugador (módulo x/3, errores) ordenado con el criterio del punto 6.
- Podio final (top 3 con personaje) y botón **Cerrar sala** (estado `cerrada`).
- **Comparar grupos**: por cada sala, cantidad de jugadores, porcentaje que desactivó la bomba, mejor jugador, promedio de módulos resueltos y promedio de tiempo final de quienes la desactivaron.

### 9. Modelo de datos (Firebase Realtime Database)

```
salas/
  {CODIGO}/
    grupo: "Grupo 1 - Ing. Sistemas"
    lenguaje: "python" | "c"
    estado: "espera" | "jugando" | "cerrada"
    semilla: 123456789
    creada: <timestamp>
    inicio: <timestamp | null>
    jugadores/
      {idJugador}/
        nombre: "Ana"
        personaje: "plankton"
        estado: "esperando" | "jugando" | "termino"
        modulos: 0..3
        errores: 0
        pistas: 0
        tiempoUsado: 0
        tiempoFinal: 0
        gano: true | false
        terminoEn: <timestamp | null>
```

### 10. Crear el proyecto de Firebase (lo hace Claude con la CLI)

1. Comprobar que exista Node.js (`node -v`). Si no está, instalar la versión LTS con `winget install OpenJS.NodeJS.LTS` y pedirle a Angélica que reinicie VS Code.
2. Instalar la CLI: `npm install -g firebase-tools`.
3. `firebase login` es interactivo y abre el navegador. Pedirle a Angélica que lo ejecute ella en la terminal de VS Code y acepte los permisos con su cuenta de Google.
4. Crear el proyecto: `firebase projects:create <id-unico> --display-name "Aqua Bomb"`. El id debe ser único en todo Firebase, por ejemplo `aquabomb-ulibre-<4 letras>`. Si falla porque la cuenta nunca ha usado Firebase, pedirle a Angélica que entre una vez a console.firebase.google.com y acepte los términos.
5. Crear la app web y obtener su configuración: `firebase apps:create web "Aqua Bomb" --project <id>` y luego `firebase apps:sdkconfig web <appId> --project <id>`. Copiar el resultado en `scripts/sala/firebase-config.js`.
6. Crear la Realtime Database (por ejemplo con `firebase init database` o `firebase database:instances:create`). Si la CLI no lo permite, darle a Angélica los clics exactos en la consola. Asegurar que `databaseURL` quede en la configuración.
7. Activar en la consola **Authentication → Método de acceso**: **Anónimo** y **Correo electrónico/contraseña**. Crear las dos cuentas de admin (Angélica y su compañera) y agregar sus `uid` en `admins/` de la Realtime Database (punto 11). Esto se hace en la web: guiar a Angélica paso a paso.
8. No se usa Firebase Hosting: el juego se publica en Netlify (punto 12). De Firebase solo se usan Realtime Database y Authentication.
9. En **Authentication → Configuración → Dominios autorizados**, agregar el dominio de Netlify cuando exista (por ejemplo `aquabomb.netlify.app`).

### 11. Firebase: conexión y seguridad

- Usar el SDK **compat** de Firebase cargado con `<script>` clásicos desde el CDN oficial (`firebase-app-compat.js`, `firebase-database-compat.js` y `firebase-auth-compat.js`), para mantener el estilo de scripts globales del proyecto. Comprobar en la documentación cuál es la versión actual.
- La configuración va en `scripts/sala/firebase-config.js`:

  ```js
  // Pegar aquí el bloque que da la consola de Firebase (Configuración del proyecto → Tus apps → Web)
  const firebaseConfig = {
    // apiKey: "...",
    // authDomain: "...",
    // databaseURL: "...",
    // projectId: "...",
    // storageBucket: "...",
    // messagingSenderId: "...",
    // appId: "..."
  };
  ```

  Si está vacío, el modo sala se deshabilita con un aviso y el modo solo funciona normal.
- Autenticación:
  - Jugadores con **autenticación anónima**: el `uid` es su `idJugador`.
  - Admins con **correo y contraseña** (Firebase Auth): una cuenta para Angélica y otra para su compañera, creadas en la consola (Authentication → Usuarios → Agregar usuario). No hay registro público de admins.
  - Lista blanca en la base de datos: `admins/{uid}: true`. Solo los `uid` que estén ahí cuentan como admin. Esos dos registros se agregan a mano desde la consola (Realtime Database → Datos); nadie puede agregarse desde la página.
  - `admin.html` muestra primero un formulario de inicio de sesión. Si el usuario no está en `admins/`, mostrar "No tienes acceso" y cerrar la sesión. Agregar botón de cerrar sesión.
  - Nunca poner una contraseña o clave de admin en el código JavaScript: cualquiera puede ver el código fuente de una página publicada. La protección real son las reglas de la base de datos.
- Reglas de seguridad de la base de datos:
  - Cualquiera autenticado puede leer una sala.
  - Solo un admin (`root.child('admins').child(auth.uid).val() === true`) crea, inicia, cierra o expulsa en las salas.
  - Nadie puede escribir en `admins/` desde la página (solo desde la consola).
  - Cada jugador solo puede escribir en su propio nodo (`auth.uid === $idJugador`) y solo mientras la sala no esté cerrada.
  - Entregar las reglas en un archivo `database.rules.json`.
- Nota: como el puntaje se calcula en el navegador, un estudiante avanzado podría alterarlo desde la consola. Para una presentación en clase es aceptable.

### 12. Publicación

El juego se publica en **Netlify** para que cada estudiante solo abra una URL. `admin.html` queda en el mismo sitio y se llega desde el botón **Profe (admin)**. Que cualquiera vea ese botón no es un problema: sin una cuenta de la lista `admins/` no puede hacer nada.

- La carpeta del proyecto tiene el `venv` y archivos que no deben subirse. Crear un script `preparar_publicacion.py` (se corre con el Python del `venv`) que copie a una carpeta `publicar/` solo lo que necesita el juego: `index.html`, `admin.html`, los `.css`, `play.js`, `scripts/` (sin `.py`) y `assets/`. Sin `venv/`, `CLAUDE.md`, `*.pdf`, `*.py` ni `database.rules.json`.
- Publicar arrastrando la carpeta `publicar/` a Netlify (app.netlify.com → Sites → Deploy manually), o con la CLI de Netlify (`npx netlify-cli deploy --dir=publicar --prod`) si Angélica prefiere que lo haga Claude.
- Después de publicar, agregar el dominio de Netlify en los dominios autorizados de Firebase Authentication.

## Orden de trabajo sugerido

1. Generador con semilla en `reglas.js` y contadores de métricas en `juego.js`, comprobando que el modo solo quede igual.
2. Pantalla de selección de modo, pantalla para entrar a sala con personajes y sala de espera (sin Firebase todavía, con datos simulados).
3. Crear el proyecto de Firebase (punto 10) y conectar el juego (`scripts/sala/`): unirse, escuchar el estado de la sala, enviar progreso y resultado.
4. `admin.html`: crear sala, lista en vivo, iniciar, ranking, cerrar y comparar grupos.
5. Autenticación y `database.rules.json` (aplicarlas con `firebase deploy --only database`).
6. Publicación en Netlify con la carpeta `publicar/`.
7. Pruebas: varias ventanas de incógnito como jugadores en la misma sala, comprobando que todos reciben la misma bomba, que el ranking ordena bien y que funciona la reconexión al recargar.
