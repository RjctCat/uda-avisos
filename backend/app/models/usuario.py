import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.config.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre = Column(String(150), nullable=False)
    correo = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    rol = Column(String(30), nullable=False, default="estudiante")
    sede_id = Column(UUID(as_uuid=True), ForeignKey("sedes.id", ondelete="SET NULL"))
    facultad_id = Column(UUID(as_uuid=True), ForeignKey("facultades.id", ondelete="SET NULL"))
    carrera_id = Column(UUID(as_uuid=True), ForeignKey("carreras.id", ondelete="SET NULL"))
    preferencias = Column(JSONB, nullable=False, default=dict, server_default="{}")
    creado_en = Column(DateTime(timezone=True), server_default=func.now())

    sede_ref = relationship("Sede", lazy="joined")
    facultad_ref = relationship("Facultad", lazy="joined")
    carrera_ref = relationship("Carrera", lazy="joined")
    anuncios = relationship("Anuncio", back_populates="usuario")
    favoritos = relationship(
        "Favorito", back_populates="usuario", cascade="all, delete-orphan", passive_deletes=True
    )

    # El frontend sigue recibiendo los nombres como texto
    @property
    def sede(self):
        return self.sede_ref.nombre if self.sede_ref else None

    @property
    def facultad(self):
        return self.facultad_ref.nombre if self.facultad_ref else None

    @property
    def carrera(self):
        return self.carrera_ref.nombre if self.carrera_ref else None
