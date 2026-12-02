"""Diagnóstico de Supabase Storage.  Uso:  python -m app.check_storage"""
import base64

import httpx

from app.config.settings import SUPABASE_BUCKET, SUPABASE_SERVICE_KEY, SUPABASE_URL

PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=="
)


def cabeceras(extra=None):
    h = {"apikey": SUPABASE_SERVICE_KEY, **(extra or {})}
    if SUPABASE_SERVICE_KEY.startswith("eyJ"):
        h["Authorization"] = f"Bearer {SUPABASE_SERVICE_KEY}"
    return h


def main():
    print(f"URL      : {SUPABASE_URL or '(vacía)'}")
    print(f"Bucket   : {SUPABASE_BUCKET}")
    k = SUPABASE_SERVICE_KEY
    tipo = ("secret nueva (sb_secret_)" if k.startswith("sb_secret_")
            else "service_role antigua (JWT)" if k.startswith("eyJ")
            else "PUBLISHABLE/ANON: NO sirve para subir archivos desde el backend" if k.startswith("sb_publishable_")
            else "desconocida")
    print(f"Clave    : {tipo}")
    if not SUPABASE_URL.startswith("https://") or "supabase.co" not in SUPABASE_URL:
        print("⚠ SUPABASE_URL debe verse así: https://TUREF.supabase.co")

    try:
        r = httpx.get(f"{SUPABASE_URL}/storage/v1/bucket/{SUPABASE_BUCKET}", headers=cabeceras(), timeout=20)
    except httpx.HTTPError as e:
        return print(f"✗ No hay conexión con SUPABASE_URL: {e}")
    print(f"\n1) Consultar bucket → {r.status_code} {r.text[:200]}")
    if r.status_code == 200:
        print("   Público:", "sí ✓" if r.json().get("public") else "NO ✗ (actívalo: Storage > bucket > Edit > Public bucket)")
    elif "PGRST125" in r.text or "Invalid path" in r.text:
        return print("   ✗ La URL apunta a otra API. En el .env deja solo https://TUREF.supabase.co")
    elif r.status_code == 404:
        return print(f"   ✗ El bucket '{SUPABASE_BUCKET}' no existe. Créalo en Storage con ese nombre exacto.")
    else:
        return print("   ✗ La clave no es válida o no tiene permisos. Usa la secret / service_role.")

    ruta = "diagnostico/prueba.png"
    r = httpx.post(f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{ruta}",
                   content=PNG, headers=cabeceras({"Content-Type": "image/png", "x-upsert": "true"}), timeout=30)
    print(f"2) Subir imagen de prueba → {r.status_code} {r.text[:200]}")
    if r.status_code not in (200, 201):
        return print("   ✗ Falla la subida. Con clave nueva (sb_secret_) prueba con la service_role antigua (pestaña 'Legacy API keys').")
    url = f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_BUCKET}/{ruta}"
    p = httpx.get(url, timeout=20)
    print(f"3) Abrir el enlace público → {p.status_code}  {'✓' if p.status_code == 200 else '✗ el bucket no es público'}")
    httpx.delete(f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{ruta}", headers=cabeceras(), timeout=20)
    print("\nTodo bien: Storage está listo." if p.status_code == 200 else "")


if __name__ == "__main__":
    main()
