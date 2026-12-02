from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class CarreraCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=150)


class CarreraUpdate(BaseModel):
    nombre: str = Field(min_length=2, max_length=150)


class CarreraOut(BaseModel):
    id: UUID
    nombre: str
    facultad_id: UUID

    model_config = ConfigDict(from_attributes=True)


class FacultadCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=150)


class FacultadUpdate(BaseModel):
    nombre: str = Field(min_length=2, max_length=150)


class FacultadOut(BaseModel):
    id: UUID
    nombre: str
    carreras: list[CarreraOut] = []

    model_config = ConfigDict(from_attributes=True)
