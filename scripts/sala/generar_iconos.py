# ===== generar_iconos.py =====  ÍCONOS DE PERSONAJES PARA LAS SALAS
# Quita el fondo (rembg, igual que limpiar_fondos.py), recorta al personaje y lo deja
# en un cuadrado transparente de 256 x 256. Resultado en assets/personajes/<id>.png
# Uso (desde la carpeta del proyecto):  venv\Scripts\python.exe scripts\sala\generar_iconos.py
import os
from PIL import Image
from rembg import remove

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SALIDA = os.path.join(BASE_DIR, "assets", "personajes")
TAMANO = 256
MARGEN = 0.06  # espacio libre alrededor del personaje

# id del personaje -> (imagen original, ¿hay que quitarle el fondo?)
PERSONAJES = {
    "bob_esponja": ("assets/juego/bod_esponja_quieto_1.jpg", True),
    "plankton": ("assets/juego/plankton_derecha.jpg", True),
    "karen": ("assets/juego/karen_derecha.jpg", True),
    "robot_secuaz_1": ("assets/juego/robot_secuaz_1_derecha.jpg", True),
    "robot_secuaz_2": ("assets/juego/robot_secuaz_2_derecha.jpg", True),
    "alix": ("assets/alix.png", False),
}


def icono(ruta, quitar_fondo):
    img = Image.open(os.path.join(BASE_DIR, ruta)).convert("RGBA")
    if quitar_fondo:
        img = remove(img)
    # Recortar a la parte visible (ignora píxeles casi transparentes)
    alfa = img.getchannel("A").point(lambda a: 255 if a > 20 else 0)
    caja = alfa.getbbox()
    if caja:
        img = img.crop(caja)
    lado = int(max(img.size) * (1 + 2 * MARGEN))
    cuadro = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    cuadro.paste(img, ((lado - img.width) // 2, (lado - img.height) // 2), img)
    return cuadro.resize((TAMANO, TAMANO), Image.LANCZOS)


if __name__ == "__main__":
    os.makedirs(SALIDA, exist_ok=True)
    for id_personaje, (ruta, quitar) in PERSONAJES.items():
        icono(ruta, quitar).save(os.path.join(SALIDA, id_personaje + ".png"), "PNG")
        print("Listo:", id_personaje)
