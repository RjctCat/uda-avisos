from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.anuncio import Anuncio
from app.models.carrera import Carrera
from app.models.oferta import OfertaAcademica
from app.models.sede import Sede
from app.models.usuario import Usuario
from app.schemas.sede import OfertaUpdate, SedeCreate, SedeOut, SedeUpdate
from app.services.auth import requiere_roles

router = APIRouter(prefix="/api/sedes", tags=["Sedes"])
solo_admin = requiere_roles("administrador")


def _sede_o_404(db: Session, sede_id: UUID) -> Sede:
    s = db.get(Sede, sede_id)
    if not s:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Sede no encontrada")
    return s


@router.get("", response_model=list[SedeOut])
def listar(db: Session = Depends(get_db)):
    return db.query(Sede).order_by(Sede.nombre).all()


@router.post("", response_model=SedeOut, status_code=status.HTTP_201_CREATED)
def crear(datos: SedeCreate, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)):
    if db.query(Sede).filter(Sede.nombre == datos.nombre).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una sede con ese nombre")
    s = Sede(nombre=datos.nombre)
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.put("/{sede_id}", response_model=SedeOut)
def renombrar(
    sede_id: UUID, datos: SedeUpdate, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)
):
    s = _sede_o_404(db, sede_id)
    if db.query(Sede).filter(Sede.nombre == datos.nombre, Sede.id != sede_id).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una sede con ese nombre")
    s.nombre = datos.nombre
    db.commit()
    db.refresh(s)
    return s


@router.put("/{sede_id}/oferta", response_model=SedeOut)
def guardar_oferta(
    sede_id: UUID, datos: OfertaUpdate, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)
):
    """Reemplaza la lista de carreras que se dictan en la sede."""
    s = _sede_o_404(db, sede_id)
    nuevas = set(datos.carrera_ids)
    if nuevas:
        existentes = {c[0] for c in db.query(Carrera.id).filter(Carrera.id.in_(nuevas)).all()}
        if nuevas - existentes:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Alguna carrera no existe")

    actuales = {o.carrera_id: o for o in s.oferta}
    for carrera_id in set(actuales) - nuevas:
        en_uso = (
            db.query(Anuncio.id).filter(Anuncio.sede_id == sede_id, Anuncio.carrera_id == carrera_id).first()
            or db.query(Usuario.id).filter(Usuario.sede_id == sede_id, Usuario.carrera_id == carrera_id).first()
        )
        if en_uso:
            nombre = db.get(Carrera, carrera_id).nombre
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"No puedes quitar «{nombre}»: hay avisos o usuarios de esa carrera en esta sede",
            )
        db.delete(actuales[carrera_id])
    for carrera_id in nuevas - set(actuales):
        db.add(OfertaAcademica(sede_id=sede_id, carrera_id=carrera_id))
    db.commit()
    db.refresh(s)
    return s


@router.delete("/{sede_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar(sede_id: UUID, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)):
    s = _sede_o_404(db, sede_id)
    if s.oferta:
        raise HTTPException(status.HTTP_409_CONFLICT, "Quita primero las carreras de la oferta de esta sede")
    if (
        db.query(Anuncio.id).filter(Anuncio.sede_id == sede_id).first()
        or db.query(Usuario.id).filter(Usuario.sede_id == sede_id).first()
    ):
        raise HTTPException(status.HTTP_409_CONFLICT, "La sede tiene anuncios o usuarios asociados")
    db.delete(s)
    db.commit()
