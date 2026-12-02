import os
from urllib.parse import urlparse
from dotenv import load_dotenv

load_dotenv()


def _raiz(url: str) -> str:
    """Deja solo https://TUREF.supabase.co (quita /rest/v1, barras finales, etc.)."""
    p = urlparse(url.strip())
    return f"{p.scheme}://{p.netloc}" if p.scheme and p.netloc else url.strip().rstrip("/")


def _requerida(nombre: str) -> str:
    valor = os.getenv(nombre)
    if not valor:
        raise RuntimeError(f"Falta la variable {nombre} en el archivo .env")
    return valor


DATABASE_URL = _requerida("DATABASE_URL")
SECRET_KEY = _requerida("SECRET_KEY")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

SUPABASE_URL = _raiz(os.getenv("SUPABASE_URL", ""))
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "anuncios")

# Orígenes del frontend permitidos (separados por coma). localhost siempre se permite.
CORS_ORIGINS = ["http://localhost:3000", "http://localhost:5173"] + [
    o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()
]

# Si se define (p. ej. "midominio.edu.bo"), solo ese dominio de correo puede registrarse.
DOMINIO_CORREO = os.getenv("DOMINIO_CORREO", "").strip().lstrip("@").lower()
