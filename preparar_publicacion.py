# ===== preparar_publicacion.py =====  COPIA A publicar/ SOLO LO QUE NECESITA EL JUEGO (para Netlify)
# Uso (desde la carpeta del proyecto):  venv\Scripts\python.exe preparar_publicacion.py
# Luego se arrastra la carpeta publicar/ a Netlify (app.netlify.com → Sites → Deploy manually).
# No se copian: venv/, CLAUDE.md, *.pdf, *.py, *.md, database.rules.json, firebase.json, .git, etc.
import os
import shutil

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DESTINO = os.path.join(BASE_DIR, "publicar")

ARCHIVOS = ["index.html", "admin.html", "play.js"]             # además, todos los .css de la raíz
CARPETAS = ["scripts", "assets"]
EXTENSIONES_EXCLUIDAS = {".py", ".pyc", ".md", ".pdf"}
CARPETAS_EXCLUIDAS = {"__pycache__", "venv", ".git"}


def ignorar(carpeta, nombres):
    return [n for n in nombres
            if n in CARPETAS_EXCLUIDAS or os.path.splitext(n)[1].lower() in EXTENSIONES_EXCLUIDAS]


def tamano_carpeta(ruta):
    return sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(ruta) for f in fs)


if __name__ == "__main__":
    if os.path.exists(DESTINO):
        shutil.rmtree(DESTINO)
    os.makedirs(DESTINO)

    archivos = ARCHIVOS + sorted(f for f in os.listdir(BASE_DIR) if f.endswith(".css"))
    for nombre in archivos:
        shutil.copy2(os.path.join(BASE_DIR, nombre), os.path.join(DESTINO, nombre))
        print("Copiado:", nombre)
    for carpeta in CARPETAS:
        shutil.copytree(os.path.join(BASE_DIR, carpeta), os.path.join(DESTINO, carpeta), ignore=ignorar)
        print("Copiada carpeta:", carpeta + "/")

    # Aviso si el modo sala todavía no tiene la configuración de Firebase
    with open(os.path.join(DESTINO, "scripts", "sala", "firebase-config.js"), encoding="utf-8") as f:
        if "databaseURL" not in f.read().replace("// databaseURL", ""):
            print("\nOJO: scripts/sala/firebase-config.js está vacío: el modo sala saldrá deshabilitado.")

    print(f"\nListo: publicar/ ({tamano_carpeta(DESTINO) / 1024 / 1024:.1f} MB). Arrástrala a Netlify.")
