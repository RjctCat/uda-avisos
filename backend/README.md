# API de UniAvisos UDABOL

Backend desarrollado con FastAPI y SQLAlchemy. PostgreSQL y Storage se alojan en
Supabase.

## Configuración

1. Crear un proyecto Supabase y un bucket público llamado `anuncios`.
2. Crear un entorno virtual, instalar las dependencias y copiar la plantilla de
   configuración:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

3. Completar `.env` con la cadena de conexión, las claves de Supabase y los
   valores requeridos. `ADMIN_CORREO` y `ADMIN_PASSWORD` permiten crear el primer
   administrador durante la inicialización.
4. Desde `backend/`, inicializar los datos y ejecutar el servidor:

   ```powershell
   python -m app.seed
   uvicorn app.main:app --reload
   ```

La documentación interactiva de la API está disponible en
`http://localhost:8000/docs`. Las tablas se crean al iniciar la aplicación;
`sql/schema.sql` también permite prepararlas manualmente desde el editor SQL de
Supabase.

## Despliegue en Render

El blueprint `render.yaml` de la raíz configura el servicio web, el comando de
inicio y la comprobación de salud. Para enlazar el repositorio en Render, se
puede seleccionar ese blueprint y completar las variables que solicita:
`DATABASE_URL`, `SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` y
`CORS_ORIGINS`.

`CORS_ORIGINS` debe incluir el origen de producción del frontend, sin barra
final. Para permitir más de uno, se separan con comas. Las claves privadas se
configuran como variables del servicio y no se guardan en el repositorio.
Después del primer despliegue, `python -m app.seed` se ejecuta una sola vez en el
entorno del servicio para crear las categorías y el administrador inicial.

## Datos académicos

Las facultades y carreras se pueden crear desde la API con una cuenta
administradora o cargar desde un archivo JSON:

```powershell
python -m app.seed --facultades RUTA.json
```

El formato de referencia está en `app/data/facultades.ejemplo.json`. Para una
base de datos existente, ejecutar `sql/migracion_sedes.sql` antes de iniciar la
versión que incorpora sedes. `oferta_academica` relaciona las carreras con las
sedes donde se dictan.

Un aviso sin sede, facultad ni carrera tiene alcance universitario. Al definir
uno o más de esos campos, el backend valida el destino con la oferta académica.
El campo `anuncios.extra` almacena datos específicos del tipo de aviso, como
filas de una tabla o la fecha y el lugar de un evento.

## Rutas principales

| Área | Operaciones |
|---|---|
| Sesión | `POST /api/auth/login`, `GET /api/auth/me` |
| Usuarios | Registro, edición, cambio de contraseña y preferencias en `/api/usuarios` |
| Administración de usuarios | Gestión de cuentas y roles en `/api/usuarios` |
| Sedes | Consulta pública y gestión administrativa en `/api/sedes` |
| Facultades y carreras | Consulta pública y gestión administrativa en `/api/facultades` y `/api/carreras` |
| Categorías | Consulta pública y gestión administrativa en `/api/categorias` |
| Avisos | Consulta, filtros y operaciones de publicación en `/api/anuncios` |
| Favoritos | Consulta y gestión en `/api/favoritos` |
| Archivos | Carga de imágenes (5 MB) y PDF (10 MB) en `/api/archivos` |

Los roles disponibles son `estudiante`, `publicador` y `administrador`. Los
publicadores gestionan sus propios avisos; los administradores gestionan todos
los avisos y pueden destacarlos. Cuando la solicitud incluye autenticación,
`GET /api/anuncios` incluye el estado `es_favorito` para cada resultado.

## Variables de entorno

La lista completa está en `.env.example`. `SUPABASE_SERVICE_KEY` es una clave
privada del servidor y no debe incluirse en la aplicación web ni en el
repositorio.
