import uuid
from sqlalchemy import Column, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.config.database import Base


class OfertaAcademica(Base):
    """Qué carreras se dictan en cada sede (una carrera puede estar en varias)."""
    __tablename__ = "oferta_academica"
    __table_args__ = (UniqueConstraint("sede_id", "carrera_id", name="uq_oferta_sede_carrera"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sede_id = Column(UUID(as_uuid=True), ForeignKey("sedes.id", ondelete="CASCADE"), nullable=False)
    carrera_id = Column(UUID(as_uuid=True), ForeignKey("carreras.id", ondelete="CASCADE"), nullable=False)
    creado_en = Column(DateTime(timezone=True), server_default=func.now())

    sede = relationship("Sede", back_populates="oferta")
