// ===== conexion.js =====  TODO LO QUE HABLA CON FIREBASE (jugadores y admin)
// Si Firebase no cargó (sin internet) o firebase-config.js está vacío, Conexion.disponible() da false
// y el juego sigue en modo solo como siempre.
// Para probar en local con los emuladores de Firebase: abrir la página con ?emulador al final de la URL.
const Conexion = (() => {
  let db = null, auth = null, desfase = 0, listo = null;

  const usarEmulador = () => new URLSearchParams(location.search).has("emulador");
  const configurada = () => typeof firebaseConfig === "object" && firebaseConfig !== null && !!firebaseConfig.databaseURL;
  const disponible = () => typeof firebase !== "undefined" && (configurada() || usarEmulador());

  // Inicia Firebase una sola vez. Devuelve false si el modo sala no se puede usar.
  function iniciar() {
    if (db) return true;
    if (!disponible()) return false;
    const emulador = usarEmulador();
    const config = emulador
      ? { apiKey: "demo-clave", authDomain: "demo-aquabomb.firebaseapp.com", projectId: "demo-aquabomb", databaseURL: "http://127.0.0.1:9000?ns=demo-aquabomb-default-rtdb" }
      : firebaseConfig;
    firebase.initializeApp(config);
    db = firebase.database(); auth = firebase.auth();
    if (emulador) {
      db.useEmulator("127.0.0.1", 9000);
      auth.useEmulator("http://127.0.0.1:9099", { disableWarnings: true });
    }
    // Diferencia entre el reloj de este PC y el del servidor (para que los tiempos sean justos)
    db.ref(".info/serverTimeOffset").on("value", s => { desfase = s.val() || 0; });
    // Espera a que Firebase recupere la sesión guardada (si la hay)
    listo = new Promise(resolver => { const quitar = auth.onAuthStateChanged(u => { quitar(); resolver(u); }); });
    return true;
  }

  const ahora = () => Date.now() + desfase;              // hora del servidor (aprox.)
  const MARCA_SERVIDOR = () => firebase.database.ServerValue.TIMESTAMP;
  const ref = ruta => db.ref(ruta);
  const leer = ruta => db.ref(ruta).once("value").then(s => s.val());
  // Escucha cambios en una ruta. Devuelve una función para dejar de escuchar.
  function escuchar(ruta, alCambiar) {
    const r = db.ref(ruta), f = s => alCambiar(s.val());
    r.on("value", f);
    return () => r.off("value", f);
  }

  // ---------- jugadores (autenticación anónima: el uid es el idJugador) ----------
  async function entrarAnonimo() {
    const usuario = await listo;
    if (usuario) return usuario.uid;
    const r = await auth.signInAnonymously();
    return r.user.uid;
  }
  // A veces la primera conexión con Firebase se queda colgada varios segundos: si una lectura tarda
  // más de LIMITE_MS, se reinicia la conexión y se intenta otra vez.
  const LIMITE_MS = 8000, INTENTOS = 4;
  async function conPaciencia(tarea) {
    for (let intento = 1; ; intento++) {
      let reloj;
      const limite = new Promise((_, rechazar) => { reloj = setTimeout(() => rechazar(new Error("tiempo agotado")), LIMITE_MS); });
      try { return await Promise.race([tarea(), limite]); }
      catch (e) {
        if (e.message !== "tiempo agotado" || intento >= INTENTOS) throw e;
        db.goOffline(); db.goOnline();
      } finally { clearTimeout(reloj); }
    }
  }
  const leerSala = codigo => conPaciencia(() => leer("salas/" + codigo));
  const unirseSala = (codigo, uid, nombre, personaje) => ref(`salas/${codigo}/jugadores/${uid}`).set({
    nombre, personaje, estado: "esperando", modulos: 0, errores: 0, pistas: 0,
    tiempoUsado: 0, tiempoFinal: 0, gano: false, terminoEn: null, unido: MARCA_SERVIDOR(),
  });
  const actualizarJugador = (codigo, uid, cambios) => ref(`salas/${codigo}/jugadores/${uid}`).update(cambios);
  const salirDeSala = (codigo, uid) => ref(`salas/${codigo}/jugadores/${uid}`).remove();
  const escucharSala = (codigo, alCambiar) => escuchar("salas/" + codigo, alCambiar);

  // ---------- admin (correo y contraseña + lista blanca admins/{uid}) ----------
  const usuarioActual = () => auth.currentUser;
  async function esperarSesion() { await listo; return auth.currentUser; }
  const entrarAdmin = (correo, clave) => auth.signInWithEmailAndPassword(correo, clave).then(r => r.user);
  const cerrarSesion = () => auth.signOut();
  const esAdmin = uid => leer("admins/" + uid).then(v => v === true).catch(() => false);
  const escucharSalas = alCambiar => escuchar("salas", alCambiar);

  // Código de 5 letras sin I ni O (para que no se confundan con 1 y 0)
  const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const codigoAlAzar = () => Array.from({ length: 5 }, () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]).join("");

  async function crearSala(grupo, lenguaje) {
    for (let intento = 0; intento < 20; intento++) {
      const codigo = codigoAlAzar();
      if (await leer("salas/" + codigo) !== null) continue;      // ya existe: probar otro
      await ref("salas/" + codigo).set({
        grupo, lenguaje, estado: "espera",
        semilla: Math.floor(Math.random() * 2147483647),
        creada: MARCA_SERVIDOR(), inicio: null,
      });
      return codigo;
    }
    throw new Error("No se pudo generar un código libre. Intenta de nuevo.");
  }
  const iniciarSala = codigo => ref("salas/" + codigo).update({ estado: "jugando", inicio: MARCA_SERVIDOR() });
  const cerrarSala = codigo => ref("salas/" + codigo).update({ estado: "cerrada" });
  const expulsarJugador = (codigo, uid) => ref("salas/" + codigo).update({ [`jugadores/${uid}`]: null, [`expulsados/${uid}`]: true });
  const borrarSala = codigo => ref("salas/" + codigo).remove();   // borra la sala con todos sus jugadores

  return {
    disponible, iniciar, ahora, MARCA_SERVIDOR, ALFABETO,
    entrarAnonimo, leerSala, unirseSala, actualizarJugador, salirDeSala, escucharSala,
    usuarioActual, esperarSesion, entrarAdmin, cerrarSesion, esAdmin, escucharSalas,
    crearSala, iniciarSala, cerrarSala, expulsarJugador, borrarSala,
  };
})();
