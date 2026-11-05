// ===== lottie_zip.js =====  LECTOR DE ARCHIVOS .lottie (compartido por celebracion.js y derrota.js)
// Un .lottie es un .zip con manifest.json, la animación en JSON y sus imágenes. Se lee sin bibliotecas.
// Si el navegador no deja leer el archivo (index.html abierto con doble clic, file://), se usa la copia
// en base64 que se pasa como segundo parámetro.
window.LottieZip = (function () {
  "use strict";

  async function bytes(ruta, base64) {
    try {
      const r = await fetch(ruta);
      if (!r.ok) throw new Error(r.status);
      return await r.arrayBuffer();
    } catch (e) {
      if (!base64) throw e;
      const bin = atob(base64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8.buffer;
    }
  }

  function leerZip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), archivos = {};
    let fin = buf.byteLength - 22;
    while (fin >= 0 && dv.getUint32(fin, true) !== 0x06054b50) fin--;          // fin del directorio central
    if (fin < 0) throw new Error("el archivo .lottie no es un zip válido");
    let p = dv.getUint32(fin + 16, true);
    const total = dv.getUint16(fin + 10, true);
    for (let k = 0; k < total; k++) {
      const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true);
      const nLen = dv.getUint16(p + 28, true), eLen = dv.getUint16(p + 30, true), cLen = dv.getUint16(p + 32, true);
      const local = dv.getUint32(p + 42, true);
      const nombre = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nLen));
      const inicio = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      archivos[nombre] = { metodo, datos: u8.subarray(inicio, inicio + tam) };
      p += 46 + nLen + eLen + cLen;
    }
    // Devuelve una función que entrega cada archivo del zip como Blob
    return async nombre => {
      const a = archivos[nombre.replace(/^\/+/, "")];
      if (!a) throw new Error("falta " + nombre + " en el .lottie");
      if (a.metodo === 0) return new Blob([a.datos]);
      return new Response(new Blob([a.datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    };
  }

  // Carga un .lottie: { anim (JSON de la animación), leer (archivo del zip → Blob) }
  async function cargar(ruta, base64) {
    const leer = leerZip(await bytes(ruta, base64));
    const manifest = JSON.parse(await (await leer("manifest.json")).text());
    const anim = JSON.parse(await (await leer(`animations/${manifest.animations[0].id}.json`)).text());
    return { anim, leer };
  }

  // Igual que cargar, pero con las imágenes incrustadas como data: URI (lo que necesita lottie-web)
  async function cargarParaLottieWeb(ruta, base64) {
    const { anim, leer } = await cargar(ruta, base64);
    await Promise.all((anim.assets || []).filter(a => a.p && !a.layers && !String(a.p).startsWith("data:")).map(async a => {
      // la ruta puede venir con su carpeta (u) o solo con el nombre: en un .lottie las imágenes van en images/
      const blob = await leer((a.u || "") + a.p).catch(() => leer("images/" + a.p));
      a.p = await new Promise((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = mal; fr.readAsDataURL(blob); });
      a.u = ""; a.e = 1;
    }));
    return anim;
  }

  return { cargar, cargarParaLottieWeb };
})();
