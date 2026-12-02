from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class SedeCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)


class SedeUpdate(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)


class OfertaUpdate(BaseModel):
    carrera_ids: list[UUID] = []


class SedeOut(BaseModel):
    id: UUID
    nombre: str
    carrera_ids: list[UUID] = []

    model_config = ConfigDict(from_attributes=True)
