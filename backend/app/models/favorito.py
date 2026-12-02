from sqlalchemy import Column, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.config.database import Base


class Favorito(Base):
    __tablename__ = "favoritos"

    usuario_id = Column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    anuncio_id = Column(
        UUID(as_uuid=True), ForeignKey("anuncios.id", ondelete="CASCADE"), primary_key=True
    )
    creado_en = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    usuario = relationship("Usuario", back_populates="favoritos")
    anuncio = relationship("Anuncio", back_populates="favoritos")
