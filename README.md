# UniAvisos UDABOL

Aplicación universitaria para publicar, consultar y organizar avisos. El proyecto
incluye una API con FastAPI y una interfaz web con React y Vite. La base de datos
y el almacenamiento de archivos utilizan Supabase.

## Estructura

- `backend/`: API, modelos, configuración y scripts SQL.
- `frontend/`: aplicación web y recursos de interfaz.

## Requisitos

- Python y Node.js con npm instalados.
- Un proyecto Supabase con PostgreSQL y Storage.
- Un bucket público llamado `anuncios` para las imágenes y archivos publicados.

## Prueba local

### Backend

1. Desde `backend/`, crear y activar un entorno virtual:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

2. Instalar dependencias y preparar la configuración local:

   ```powershell
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

3. Completar las variables de `.env` con los datos del proyecto Supabase y,
   opcionalmente, las credenciales del primer administrador.
4. Crear tablas y datos iniciales, e iniciar la API:

   ```powershell
   python -m app.seed
   uvicorn app.main:app --reload
   ```

   La documentación interactiva queda disponible en `http://localhost:8000/docs`.

### Frontend

1. Desde `frontend/`, preparar la configuración local:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Confirmar que `VITE_API_URL` apunte a la API y ejecutar:

   ```powershell
   npm install
   npm run dev
   ```

   Vite informa la dirección local de la aplicación, normalmente
   `http://localhost:5173`.

El archivo `frontend/.env` debe apuntar a `http://localhost:8000`. La API permite
los orígenes locales de desarrollo de forma predeterminada. Se puede omitir el
paso de `python -m app.seed` si no se necesita crear los datos iniciales.

## Despliegue

### Backend en Render

1. Importar el repositorio en Render y seleccionar el blueprint `render.yaml`.
   El servicio usa `backend/` como directorio raíz y publica la API con Uvicorn.
2. Completar en Render las variables solicitadas por el blueprint:
   `DATABASE_URL`, `SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` y
   `CORS_ORIGINS`.
3. Configurar `CORS_ORIGINS` con el origen público de Vercel, por ejemplo
   `https://nombre-del-proyecto.vercel.app`, sin barra final. Se pueden indicar
   varios orígenes separados por comas.
4. Después del primer despliegue, ejecutar `python -m app.seed` una sola vez
   desde el entorno del backend para crear las categorías y el administrador.
   `ADMIN_NOMBRE`, `ADMIN_CORREO` y `ADMIN_PASSWORD` se pueden añadir como
   variables de entorno antes de inicializar los datos.

`DATABASE_URL` debe apuntar a PostgreSQL de Supabase y `SECRET_KEY` debe ser una
clave aleatoria segura. Las claves de Supabase se guardan únicamente en Render.
El plan gratuito de Render puede suspender el servicio cuando no recibe tráfico.

### Frontend en Vercel

1. Importar el mismo repositorio en Vercel y establecer `frontend/` como
   **Root Directory**.
2. Configurar `VITE_API_URL` con la URL pública del backend de Render, sin barra
   final.
3. Desplegar el proyecto. `frontend/vercel.json` configura el fallback de las
   rutas de React Router sin redirigir las solicitudes de assets a `index.html`.

Vite incorpora `VITE_API_URL` durante la compilación, por lo que un cambio en esa
variable requiere un nuevo despliegue. En la configuración local se mantiene
`http://localhost:8000`.

## Documentación por componente

- [Configuración y rutas del backend](./backend/README.md)
- [Funciones y ejecución del frontend](./frontend/README.md)
- [Blueprint de Render](./render.yaml)
- [Configuración de rutas de Vercel](./frontend/vercel.json)

Los archivos `.env` contienen configuración local y no se deben publicar. Las
plantillas `.env.example` incluyen valores de ejemplo y pueden mantenerse en el
repositorio.
