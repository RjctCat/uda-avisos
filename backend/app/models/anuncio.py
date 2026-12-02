import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func, Integer, Boolean
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.config.database import Base


class Anuncio(Base):
    __tablename__ = "anuncios"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    titulo = Column(String(200), nullable=False)
    resumen = Column(Text)
    contenido = Column(Text, nullable=False)
    categoria_id = Column(UUID(as_uuid=True), ForeignKey("categorias.id"), nullable=False)
    usuario_id = Column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=False)
    sede_id = Column(UUID(as_uuid=True), ForeignKey("sedes.id", ondelete="SET NULL"))
    facultad_id = Column(UUID(as_uuid=True), ForeignKey("facultades.id", ondelete="SET NULL"))
    carrera_id = Column(UUID(as_uuid=True), ForeignKey("carreras.id", ondelete="SET NULL"))
    importancia = Column(String(20), default="normal")
    imagen_url = Column(Text)
    archivo_url = Column(Text)
    fecha_publicacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_vencimiento = Column(DateTime(timezone=True))
    creado_en = Column(DateTime(timezone=True), server_default=func.now())
    tipo = Column(String(20), nullable=False, default="note", server_default="note")
    pin = Column(String(20), nullable=False, default="pin-red", server_default="pin-red")
    pos_x = Column(Integer)
    pos_y = Column(Integer)
    rotacion = Column(Integer, nullable=False, default=0, server_default="0")
    z_index = Column(Integer, nullable=False, default=1, server_default="1")
    # Datos propios de cada tipo (p. ej. filas de la tabla, fecha y lugar de un evento)
    destacado = Column(Boolean, nullable=False, default=False, server_default="false")
    extra = Column(JSONB, nullable=False, default=dict, server_default="{}")

    usuario = relationship("Usuario", back_populates="anuncios", lazy="selectin")
    categoria = relationship("Categoria", back_populates="anuncios")
    sede_ref = relationship("Sede", lazy="joined")
    facultad_ref = relationship("Facultad", lazy="joined")
    carrera_ref = relationship("Carrera", lazy="joined")
    favoritos = relationship(
        "Favorito", back_populates="anuncio", cascade="all, delete-orphan", passive_deletes=True
    )

    es_favorito = False  # se rellena por petición según el usuario que consulta

    @property
    def autor(self):
        return self.usuario.nombre if self.usuario else None

    @property
    def sede(self):
        return self.sede_ref.nombre if self.sede_ref else None

    @property
    def facultad(self):
        return self.facultad_ref.nombre if self.facultad_ref else None

    @property
    def carrera(self):
        return self.carrera_ref.nombre if self.carrera_ref else None
