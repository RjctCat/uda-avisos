from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Preferencias(BaseModel):
    tema: Literal["auto", "claro", "oscuro"] = "auto"
    vista: Literal["tablero", "lista", "3d"] = "tablero"
    notificar_urgentes: bool = True
    avatar: Literal["verde", "dorado", "azul", "granate", "gris"] = "verde"


class PreferenciasUpdate(BaseModel):
    tema: Literal["auto", "claro", "oscuro"] | None = None
    vista: Literal["tablero", "lista", "3d"] | None = None
    notificar_urgentes: bool | None = None
    avatar: Literal["verde", "dorado", "azul", "granate", "gris"] | None = None


class UsuarioCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=150)
    correo: EmailStr
    password: str = Field(min_length=8, max_length=72)
    sede_id: UUID | None = None
    facultad_id: UUID | None = None
    carrera_id: UUID | None = None


class UsuarioAdminCreate(UsuarioCreate):
    rol: Literal["estudiante", "publicador", "administrador"] = "estudiante"


class UsuarioUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=150)
    correo: EmailStr | None = None
    sede_id: UUID | None = None
    facultad_id: UUID | None = None
    carrera_id: UUID | None = None


class UsuarioAdminUpdate(UsuarioUpdate):
    password: str | None = Field(default=None, min_length=8, max_length=72)
    rol: Literal["estudiante", "publicador", "administrador"] = "estudiante"


class RolUpdate(BaseModel):
    rol: Literal["estudiante", "publicador", "administrador"]


class CambiarPassword(BaseModel):
    password_actual: str = Field(min_length=1, max_length=72)
    password_nueva: str = Field(min_length=8, max_length=72)


class UsuarioOut(BaseModel):
    id: UUID
    nombre: str
    correo: EmailStr
    rol: str
    sede_id: UUID | None
    sede: str | None
    facultad_id: UUID | None
    carrera_id: UUID | None
    facultad: str | None
    carrera: str | None
    preferencias: dict
    creado_en: datetime

    model_config = ConfigDict(from_attributes=True)