# Interfaz web de UniAvisos UDABOL

Aplicación de React compilada con Vite. Los estilos se encuentran en `src/` y
la URL de la API se configura mediante `VITE_API_URL`.

## Ejecución local

Desde `frontend/`, copiar `.env.example` a `.env`, confirmar que
`VITE_API_URL` apunte al backend y ejecutar:

```powershell
npm install
npm run dev
```

Vite muestra la dirección local, normalmente `http://localhost:5173`. El backend
debe permitir ese origen en `CORS_ORIGINS` cuando se utiliza otro dominio o una
configuración distinta de desarrollo.

## Despliegue en Vercel

Al importar el repositorio, establecer `frontend/` como **Root Directory** y
configurar la variable de entorno `VITE_API_URL` con la URL pública del backend
de Render, sin barra final. `vercel.json` redirige las rutas de la aplicación a
`index.html` para que React Router pueda resolverlas sin interceptar archivos
estáticos inexistentes. Si un despliegue deja una pestaña con un chunk 3D antiguo,
la vista intenta recargar una sola vez para obtener los módulos vigentes.

La variable `VITE_API_URL` se incorpora durante la compilación; cualquier cambio
requiere un nuevo despliegue. La configuración de desarrollo conserva
`http://localhost:8000`.

## Funcionalidades

- Consulta y búsqueda de avisos con filtros académicos y por categoría.
- Inicio de sesión, registro y preferencias de tema.
- Favoritos y vista detallada de cada aviso.
- Publicación y administración de avisos, con diseños de comunicado, nota,
  tabla, afiche e imagen.
- Tablero 2D con notas movibles, zoom y posiciones guardadas en el servidor.
- Selección de sede, facultad, carrera y alcance de los avisos.
- Vista de galería 3D desde la navegación.

Los avisos de tipo `table` utilizan `extra` con la estructura
`{"columnas": ["Hora", "Aula"], "filas": [["08:00", "A-1"]]}`. Cuando no existe
esa estructura, la interfaz muestra el aviso como comunicado.

## Comandos

```powershell
npm run dev
npm run build
```

Vitest está configurado con `npm test`; todavía no hay archivos de prueba bajo
`src/**/*.test.js`.
