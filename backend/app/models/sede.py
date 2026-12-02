import uuid
from sqlalchemy import Column, String, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.config.database import Base


class Sede(Base):
    __tablename__ = "sedes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre = Column(String(100), nullable=False, unique=True)
    creado_en = Column(DateTime(timezone=True), server_default=func.now())

    oferta = relationship(
        "OfertaAcademica", back_populates="sede", cascade="all, delete-orphan",
        passive_deletes=True, lazy="selectin",
    )

    @property
    def carrera_ids(self):
        return [o.carrera_id for o in self.oferta]
