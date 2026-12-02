import uuid
from sqlalchemy import Column, String, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.config.database import Base


class Facultad(Base):
    __tablename__ = "facultades"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre = Column(String(150), nullable=False, unique=True)
    creado_en = Column(DateTime(timezone=True), server_default=func.now())

    carreras = relationship(
        "Carrera", back_populates="facultad", order_by="Carrera.nombre", lazy="selectin"
    )
