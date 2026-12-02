"""Carga inicial. Uso:
    python -m app.seed                         # categorías + administrador (ADMIN_CORREO / ADMIN_PASSWORD del .env)
    python -m app.seed --facultades RUTA.json  # además, facultades y carreras desde un JSON
Se puede ejecutar varias veces: no duplica nada."""
import json
import os
import sys

from app.config.database import Base, SessionLocal, engine
from app import models  # noqa: F401  (registra las tablas)
from app.models.carrera import Carrera
from app.models.categoria import Categoria
from app.models.facultad import Facultad
from app.models.usuario import Usuario
from app.services.seguridad import hashear_password

CATEGORIAS = [
    ("Académico", "Clases, exámenes, calendario y trámites académicos"),
    ("Eventos", "Charlas, talleres, congresos y actividades"),
    ("Becas y convocatorias", "Becas, pasantías y convocatorias abiertas"),
    ("Administrativo", "Pagos, documentos y comunicados de las oficinas"),
    ("Bienestar", "Salud, deportes y vida universitaria"),
]


def main():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        for nombre, descripcion in CATEGORIAS:
            if not db.query(Categoria).filter(Categoria.nombre == nombre).first():
                db.add(Categoria(nombre=nombre, descripcion=descripcion))

        correo, password = os.getenv("ADMIN_CORREO"), os.getenv("ADMIN_PASSWORD")
        if correo and password:
            if len(password) < 8:
                sys.exit("ADMIN_PASSWORD debe tener al menos 8 caracteres")
            if not db.query(Usuario).filter(Usuario.correo == correo).first():
                db.add(Usuario(
                    nombre=os.getenv("ADMIN_NOMBRE", "Administrador"),
                    correo=correo,
                    password_hash=hashear_password(password),
                    rol="administrador",
                ))
                print(f"Administrador creado: {correo}")
        else:
            print("Sin ADMIN_CORREO / ADMIN_PASSWORD: no se creó administrador")

        if "--facultades" in sys.argv:
            ruta = sys.argv[sys.argv.index("--facultades") + 1]
            with open(ruta, encoding="utf-8") as f:
                datos = json.load(f)
            for nombre_fac, carreras in datos.items():
                fac = db.query(Facultad).filter(Facultad.nombre == nombre_fac).first()
                if not fac:
                    fac = Facultad(nombre=nombre_fac)
                    db.add(fac)
                    db.flush()
                existentes = {c.nombre for c in fac.carreras}
                for nombre_car in carreras:
                    if nombre_car not in existentes:
                        db.add(Carrera(facultad_id=fac.id, nombre=nombre_car))
        db.commit()
    print("Listo")


if __name__ == "__main__":
    main()
