import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.config.database import Base


class Carrera(Base):
    __tablename__ = "carreras"
    __table_args__ = (UniqueConstraint("facultad_id", "nombre", name="uq_carrera_facultad_nombre"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    facultad_id = Column(
        UUID(as_uuid=True), ForeignKey("facultades.id", ondelete="RESTRICT"), nullable=False
    )
    nombre = Column(String(150), nullable=False)
    creado_en = Column(DateTime(timezone=True), server_default=func.now())

    facultad = relationship("Facultad", back_populates="carreras")
