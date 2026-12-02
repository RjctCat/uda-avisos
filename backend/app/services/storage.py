import logging
import uuid

import httpx
from fastapi import HTTPException, UploadFile, status

from app.config.settings import SUPABASE_BUCKET, SUPABASE_SERVICE_KEY, SUPABASE_URL

TIPOS_IMAGEN = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TIPOS_PDF = {"application/pdf": ".pdf"}

logger = logging.getLogger("uvicorn.error")

MAX_IMAGEN = 5 * 1024 * 1024   # 5 MB
MAX_PDF = 10 * 1024 * 1024     # 10 MB


def _motivo(respuesta: httpx.Response) -> str:
    """Mensaje legible del error que devolvió Supabase Storage."""
    try:
        datos = respuesta.json()
        return str(datos.get("message") or datos.get("error") or datos)[:200]
    except ValueError:
        return respuesta.text[:200]


def _firma_valida(contenido: bytes, tipo: str) -> bool:
    """Comprueba los primeros bytes del archivo, no solo lo que declara el cliente."""
    if tipo == "image/jpeg":
        return contenido[:3] == b"\xff\xd8\xff"
    if tipo == "image/png":
        return contenido[:8] == b"\x89PNG\r\n\x1a\n"
    if tipo == "image/webp":
        return contenido[:4] == b"RIFF" and contenido[8:12] == b"WEBP"
    if tipo == "application/pdf":
        return contenido[:5] == b"%PDF-"
    return False


async def subir_archivo(
    archivo: UploadFile,
    carpeta: str,
    tipos_permitidos: dict[str, str],
    max_bytes: int,
) -> str:
    url_base, clave, bucket = SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_BUCKET

    if not url_base or not clave:
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "El almacenamiento de archivos no está configurado",
        )

    tipo = archivo.content_type
    if tipo not in tipos_permitidos:
        permitidos = ", ".join(tipos_permitidos)
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, f"Tipo no permitido. Usa: {permitidos}"
        )

    contenido = await archivo.read(max_bytes + 1)
    if len(contenido) > max_bytes:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"El archivo supera {max_bytes // (1024 * 1024)} MB",
        )
    if not _firma_valida(contenido, tipo):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "El contenido no coincide con el tipo de archivo"
        )

    ruta = f"{carpeta}/{uuid.uuid4().hex}{tipos_permitidos[tipo]}"
    endpoint = f"{url_base}/storage/v1/object/{bucket}/{ruta}"

    headers = {"apikey": clave, "Content-Type": tipo}
    # Las claves antiguas (JWT, empiezan con "eyJ") también van como Bearer.
    # Las nuevas (sb_secret_...) solo van en apikey.
    if clave.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {clave}"

    try:
        async with httpx.AsyncClient(timeout=30) as cliente:
            respuesta = await cliente.post(endpoint, content=contenido, headers=headers)
    except httpx.HTTPError as e:
        logger.error("Storage: no se pudo conectar con %s: %s", url_base, e)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "No se pudo conectar con Supabase Storage. Revisa SUPABASE_URL en el .env",
        ) from e

    if respuesta.status_code not in (200, 201):
        logger.error("Storage rechazó la subida (%s): %s", respuesta.status_code, respuesta.text)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            f"Supabase Storage respondió {respuesta.status_code}: {_motivo(respuesta)}",
        )

    return f"{url_base}/storage/v1/object/public/{bucket}/{ruta}"