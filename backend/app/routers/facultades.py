from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.anuncio import Anuncio
from app.models.carrera import Carrera
from app.models.facultad import Facultad
from app.models.usuario import Usuario
from app.schemas.facultad import (
    CarreraCreate, CarreraOut, CarreraUpdate, FacultadCreate, FacultadOut, FacultadUpdate,
)
from app.services.auth import requiere_roles

router = APIRouter(prefix="/api/facultades", tags=["Facultades"])
router_carreras = APIRouter(prefix="/api/carreras", tags=["Carreras"])
solo_admin = requiere_roles("administrador")


def _facultad_o_404(db: Session, facultad_id: UUID) -> Facultad:
    f = db.get(Facultad, facultad_id)
    if not f:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Facultad no encontrada")
    return f


def _carrera_o_404(db: Session, carrera_id: UUID) -> Carrera:
    c = db.get(Carrera, carrera_id)
    if not c:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Carrera no encontrada")
    return c


def _en_uso(db: Session, columna_anuncio, columna_usuario, valor) -> bool:
    return bool(
        db.query(Anuncio.id).filter(columna_anuncio == valor).first()
        or db.query(Usuario.id).filter(columna_usuario == valor).first()
    )


# ---------- Facultades (lectura pública: alimenta filtros y registro) ----------
@router.get("", response_model=list[FacultadOut])
def listar(db: Session = Depends(get_db)):
    return db.query(Facultad).order_by(Facultad.nombre).all()


@router.post("", response_model=FacultadOut, status_code=status.HTTP_201_CREATED)
def crear(datos: FacultadCreate, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)):
    if db.query(Facultad).filter(Facultad.nombre == datos.nombre).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una facultad con ese nombre")
    f = Facultad(nombre=datos.nombre)
    db.add(f)
    db.commit()
    db.refresh(f)
    return f


@router.put("/{facultad_id}", response_model=FacultadOut)
def actualizar(
    facultad_id: UUID, datos: FacultadUpdate,
    db: Session = Depends(get_db), _: Usuario = Depends(solo_admin),
):
    f = _facultad_o_404(db, facultad_id)
    if db.query(Facultad).filter(Facultad.nombre == datos.nombre, Facultad.id != facultad_id).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una facultad con ese nombre")
    f.nombre = datos.nombre
    db.commit()
    db.refresh(f)
    return f


@router.delete("/{facultad_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar(facultad_id: UUID, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)):
    f = _facultad_o_404(db, facultad_id)
    if f.carreras:
        raise HTTPException(status.HTTP_409_CONFLICT, "La facultad tiene carreras registradas")
    if _en_uso(db, Anuncio.facultad_id, Usuario.facultad_id, facultad_id):
        raise HTTPException(status.HTTP_409_CONFLICT, "La facultad tiene anuncios o usuarios asociados")
    db.delete(f)
    db.commit()


# ---------- Carreras ----------
@router.post("/{facultad_id}/carreras", response_model=CarreraOut, status_code=status.HTTP_201_CREATED)
def crear_carrera(
    facultad_id: UUID, datos: CarreraCreate,
    db: Session = Depends(get_db), _: Usuario = Depends(solo_admin),
):
    _facultad_o_404(db, facultad_id)
    if db.query(Carrera).filter(Carrera.facultad_id == facultad_id, Carrera.nombre == datos.nombre).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Esa carrera ya existe en la facultad")
    c = Carrera(facultad_id=facultad_id, nombre=datos.nombre)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router_carreras.put("/{carrera_id}", response_model=CarreraOut)
def actualizar_carrera(
    carrera_id: UUID, datos: CarreraUpdate,
    db: Session = Depends(get_db), _: Usuario = Depends(solo_admin),
):
    c = _carrera_o_404(db, carrera_id)
    if db.query(Carrera).filter(
        Carrera.facultad_id == c.facultad_id, Carrera.nombre == datos.nombre, Carrera.id != carrera_id
    ).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Esa carrera ya existe en la facultad")
    c.nombre = datos.nombre
    db.commit()
    db.refresh(c)
    return c


@router_carreras.delete("/{carrera_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_carrera(carrera_id: UUID, db: Session = Depends(get_db), _: Usuario = Depends(solo_admin)):
    c = _carrera_o_404(db, carrera_id)
    if _en_uso(db, Anuncio.carrera_id, Usuario.carrera_id, carrera_id):
        raise HTTPException(status.HTTP_409_CONFLICT, "La carrera tiene anuncios o usuarios asociados")
    db.delete(c)
    db.commit()
