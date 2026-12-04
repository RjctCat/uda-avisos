from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session, joinedload

from app.config.database import get_db
from app.models.anuncio import Anuncio
from app.models.carrera import Carrera
from app.models.categoria import Categoria
from app.models.facultad import Facultad
from app.models.favorito import Favorito
from app.models.sede import Sede
from app.models.usuario import Usuario
from app.schemas.anuncio import AnuncioCreate, AnuncioUpdate, AnuncioOut, Importancia, Tipo
from app.services.auth import get_usuario_opcional, requiere_roles
from app.services.catalogo import validar_destino

router = APIRouter(prefix="/api/anuncios", tags=["Anuncios"])

puede_publicar = requiere_roles("publicador", "administrador")

# Campos que no admiten null: si el cliente los manda vacíos se ignoran
NO_NULOS = {
    "titulo", "contenido", "categoria_id", "importancia", "tipo", "pin",
    "rotacion", "z_index", "destacado", "extra", "fecha_publicacion",
}


def obtener_o_404(db: Session, anuncio_id: UUID) -> Anuncio:
    anuncio = db.get(Anuncio, anuncio_id)
    if not anuncio:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Anuncio no encontrado")
    return anuncio


def verificar_propiedad(anuncio: Anuncio, usuario: Usuario):
    if usuario.rol != "administrador" and anuncio.usuario_id != usuario.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo puedes gestionar tus propios anuncios")


def marcar_favoritos(db: Session, anuncios: list[Anuncio], usuario: Usuario | None):
    ids: set = set()
    if usuario and anuncios:
        filas = (
            db.query(Favorito.anuncio_id)
            .filter(
                Favorito.usuario_id == usuario.id,
                Favorito.anuncio_id.in_([a.id for a in anuncios]),
            )
            .all()
        )
        ids = {f[0] for f in filas}
    for a in anuncios:
        a.es_favorito = a.id in ids
    return anuncios


@router.get("", response_model=list[AnuncioOut])
def listar(
    q: str | None = Query(None, description="Buscar por título, resumen, contenido, facultad o carrera"),
    categoria_id: UUID | None = None,
    sede_id: UUID | None = None,
    facultad_id: UUID | None = None,
    carrera_id: UUID | None = None,
    tipo: Tipo | None = None,
    importancia: Importancia | None = None,
    destacado: bool | None = None,
    usuario_id: UUID | None = Query(None, description="Solo anuncios de este autor (\"Mis anuncios\")"),
    solo_vigentes: bool = True,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    actual: Usuario | None = Depends(get_usuario_opcional),
):
    consulta = (
        db.query(Anuncio)
        .options(joinedload(Anuncio.categoria))
        .outerjoin(Facultad, Anuncio.facultad_id == Facultad.id)
        .outerjoin(Carrera, Anuncio.carrera_id == Carrera.id)
        .outerjoin(Sede, Anuncio.sede_id == Sede.id)
    )

    if q:
        termino = f"%{q}%"
        consulta = consulta.filter(
            or_(
                Anuncio.titulo.ilike(termino),
                Anuncio.resumen.ilike(termino),
                Anuncio.contenido.ilike(termino),
                Facultad.nombre.ilike(termino),
                Carrera.nombre.ilike(termino),
                Sede.nombre.ilike(termino),
            )
        )
    if categoria_id:
        consulta = consulta.filter(Anuncio.categoria_id == categoria_id)
    if tipo:
        consulta = consulta.filter(Anuncio.tipo == tipo)
    if importancia:
        consulta = consulta.filter(Anuncio.importancia == importancia)
    if destacado is not None:
        consulta = consulta.filter(Anuncio.destacado == destacado)
    if usuario_id:
        consulta = consulta.filter(Anuncio.usuario_id == usuario_id)

    if carrera_id:
        facultad_id = validar_destino(db, None, facultad_id, carrera_id, estricto=False)
        consulta = consulta.filter(or_(
            and_(Anuncio.carrera_id == carrera_id, Anuncio.facultad_id == facultad_id),
            and_(Anuncio.carrera_id.is_(None), Anuncio.facultad_id == facultad_id),
            and_(Anuncio.carrera_id.is_(None), Anuncio.facultad_id.is_(None)),
        ))
    elif facultad_id:
        consulta = consulta.filter(or_(
            Anuncio.facultad_id == facultad_id,
            and_(Anuncio.carrera_id.is_(None), Anuncio.facultad_id.is_(None)),
        ))

    if sede_id:
        consulta = consulta.filter(or_(Anuncio.sede_id == sede_id, Anuncio.sede_id.is_(None)))

    if solo_vigentes:
        ahora = datetime.now(timezone.utc)
        consulta = consulta.filter(
            Anuncio.fecha_publicacion <= ahora,
            or_(Anuncio.fecha_vencimiento.is_(None), Anuncio.fecha_vencimiento > ahora),
        )

    anuncios = (
        consulta.order_by(Anuncio.destacado.desc(), Anuncio.fecha_publicacion.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return marcar_favoritos(db, anuncios, actual)


@router.get("/{anuncio_id}", response_model=AnuncioOut)
def detalle(
    anuncio_id: UUID,
    db: Session = Depends(get_db),
    actual: Usuario | None = Depends(get_usuario_opcional),
):
    anuncio = obtener_o_404(db, anuncio_id)
    marcar_favoritos(db, [anuncio], actual)
    return anuncio


@router.post("", response_model=AnuncioOut, status_code=status.HTTP_201_CREATED)
def crear(
    datos: AnuncioCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(puede_publicar),
):
    if not db.get(Categoria, datos.categoria_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La categoría no existe")
    if datos.destacado and usuario.rol != "administrador":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo el administrador puede destacar anuncios")

    valores = datos.model_dump(exclude_none=True)
    facultad_id = validar_destino(db, datos.sede_id, datos.facultad_id, datos.carrera_id)
    if facultad_id:
        valores["facultad_id"] = facultad_id

    anuncio = Anuncio(**valores, usuario_id=usuario.id)
    db.add(anuncio)
    db.commit()
    db.refresh(anuncio)
    return anuncio


@router.put("/{anuncio_id}", response_model=AnuncioOut)
def actualizar(
    anuncio_id: UUID,
    datos: AnuncioUpdate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(puede_publicar),
):
    anuncio = obtener_o_404(db, anuncio_id)
    verificar_propiedad(anuncio, usuario)

    cambios = {
        k: v for k, v in datos.model_dump(exclude_unset=True).items()
        if not (v is None and k in NO_NULOS)
    }
    if "categoria_id" in cambios and not db.get(Categoria, cambios["categoria_id"]):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La categoría no existe")
    if "destacado" in cambios and usuario.rol != "administrador":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo el administrador puede destacar anuncios")
    if {"sede_id", "facultad_id", "carrera_id"} & cambios.keys():
        cambios["facultad_id"] = validar_destino(
            db,
            cambios.get("sede_id", anuncio.sede_id),
            cambios.get("facultad_id", anuncio.facultad_id),
            cambios.get("carrera_id", anuncio.carrera_id),
        )

    for campo, valor in cambios.items():
        setattr(anuncio, campo, valor)
    db.commit()
    db.refresh(anuncio)
    return anuncio


@router.delete("/{anuncio_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar(
    anuncio_id: UUID,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(puede_publicar),
):
    anuncio = obtener_o_404(db, anuncio_id)
    verificar_propiedad(anuncio, usuario)
    db.delete(anuncio)
    db.commit()
