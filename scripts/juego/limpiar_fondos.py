import os
from rembg import remove
from PIL import Image

# --- CONFIGURACIÓN INTELIGENTE DE RUTAS ---
# Busca la carpeta raíz del proyecto subiendo dos niveles desde scripts/juego/
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

# Carpeta donde están tus imágenes originales (con fondo)
CARPETA_ENTRADA = os.path.join(BASE_DIR, "assets", "juego")

# Carpeta donde se guardarán las imágenes limpias
CARPETA_SALIDA = os.path.join(BASE_DIR, "assets", "juego", "nueva_imagen")

# Crear la carpeta de salida si no existe
if not os.path.exists(CARPETA_SALIDA):
    os.makedirs(CARPETA_SALIDA)

print(f"Buscando imágenes en: {CARPETA_ENTRADA}")
print(f"Guardando resultados en: {CARPETA_SALIDA}\n")

# Procesar todas las imágenes
for archivo in os.listdir(CARPETA_ENTRADA):
    if archivo.lower().endswith(('.jpg', '.jpeg', '.png')):
        ruta_entrada = os.path.join(CARPETA_ENTRADA, archivo)
        nombre_sin_ext = os.path.splitext(archivo)[0]
        ruta_salida = os.path.join(CARPETA_SALIDA, nombre_sin_ext + ".png")
        
        print(f"Procesando: {archivo}...")
        try:
            # Abrir imagen
            img = Image.open(ruta_entrada)
            # Quitar fondo con rembg
            img_sin_fondo = remove(img)
            # Guardar como PNG (obligatorio para transparencia)
            img_sin_fondo.save(ruta_salida, "PNG")
            print(f"✅ Guardado: {nombre_sin_ext}.png")
        except Exception as e:
            print(f"❌ Error con {archivo}: {e}")

print("\n¡Proceso terminado! Ahora puedes jugar.")