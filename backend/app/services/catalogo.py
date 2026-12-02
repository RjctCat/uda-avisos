from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.carrera import Carrera
from app.models.facultad import Facultad
from app.models.oferta import OfertaAcademica
from app.models.sede import Sede


def validar_destino(
    db: Session,
    sede_id: UUID | None,
    facultad_id: UUID | None,
    carrera_id: UUID | None,
    estricto: bool = True,
) -> UUID | None:
    """Comprueba que sede, facultad y carrera existan y sean coherentes entre sí.
    Con estricto=True además exige que la carrera (o la facultad) se ofrezca en esa sede.
    Devuelve la facultad que corresponde (si solo llega la carrera, la deduce)."""
    if sede_id and not db.get(Sede, sede_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La sede no existe")
    if carrera_id:
        carrera = db.get(Carrera, carrera_id)
        if not carrera:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "La carrera no existe")
        if facultad_id and carrera.facultad_id != facultad_id:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_ENTITY, "La carrera no pertenece a esa facultad"
            )
        facultad_id = carrera.facultad_id
    elif facultad_id and not db.get(Facultad, facultad_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La facultad no existe")

    if estricto and sede_id:
        if carrera_id:
            existe = (
                db.query(OfertaAcademica.id)
                .filter(OfertaAcademica.sede_id == sede_id, OfertaAcademica.carrera_id == carrera_id)
                .first()
            )
            if not existe:
                raise HTTPException(
                    status.HTTP_422_UNPROCESSABLE_ENTITY, "Esa carrera no se ofrece en esa sede"
                )
        elif facultad_id:
            existe = (
                db.query(OfertaAcademica.id)
                .join(Carrera, Carrera.id == OfertaAcademica.carrera_id)
                .filter(OfertaAcademica.sede_id == sede_id, Carrera.facultad_id == facultad_id)
                .first()
            )
            if not existe:
                raise HTTPException(
                    status.HTTP_422_UNPROCESSABLE_ENTITY, "Esa facultad no tiene carreras en esa sede"
                )
    return facultad_id
