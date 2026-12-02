from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.anuncio import Anuncio
from app.models.favorito import Favorito
from app.models.usuario import Usuario
from app.schemas.anuncio import AnuncioOut
from app.services.auth import get_usuario_actual

router = APIRouter(prefix="/api/favoritos", tags=["Favoritos"])


@router.get("", response_model=list[AnuncioOut])
def mis_favoritos(db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    return (
        db.query(Anuncio)
        .join(Favorito, Favorito.anuncio_id == Anuncio.id)
        .filter(Favorito.usuario_id == usuario.id)
        .order_by(Favorito.creado_en.desc())
        .all()
    )


@router.get("/ids", response_model=list[UUID])
def mis_favoritos_ids(db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    """Solo los ids: sirve para pintar la estrella en listas y tablero con una sola consulta."""
    filas = db.query(Favorito.anuncio_id).filter(Favorito.usuario_id == usuario.id).all()
    return [f[0] for f in filas]


@router.put("/{anuncio_id}", status_code=status.HTTP_204_NO_CONTENT)
def agregar(anuncio_id: UUID, db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    if not db.get(Anuncio, anuncio_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Anuncio no encontrado")
    if not db.get(Favorito, (usuario.id, anuncio_id)):
        db.add(Favorito(usuario_id=usuario.id, anuncio_id=anuncio_id))
        db.commit()


@router.delete("/{anuncio_id}", status_code=status.HTTP_204_NO_CONTENT)
def quitar(anuncio_id: UUID, db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    favorito = db.get(Favorito, (usuario.id, anuncio_id))
    if favorito:
        db.delete(favorito)
        db.commit()
