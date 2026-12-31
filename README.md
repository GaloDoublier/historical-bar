# Historical Bar

El menú ofrece José de San Martín y Lionel Messi. Next.js consume el catálogo y el chat de NestJS. Las respuestas son pregrabadas y el historial dura mientras la sala esté abierta. Gemini y RAG quedan para otras entregas del [plan de fase 2](docs/development/backend-llm-plan.md).

## Preparar los retratos

En la sala, abrí los ajustes y elegí **Editar personaje → Configurar rostro**. Confirmá los puntos en el editor y usá **Guardar y abrir conversación**. Cada navegador guarda solo los ajustes visuales en localStorage. **Restablecer original** elimina esa personalización. Los personajes antiguos en IndexedDB se conservan fuera del selector.

Con `pnpm dev`, después de confirmar el rostro, **Exportar configuración JSON** descarga el rig. Para compartirlo, reemplazá el archivo del mismo nombre en `frontend/src/features/characters/presets/`, verificá el resultado sin personalizaciones y volvé a compilar. Las fotos están en `frontend/public/assets/images/default-characters/`. Mientras falten los puntos, la sala muestra la escena base.

## Arranque local

Usá Node.js 24 y pnpm 10.28.1. Desde la raíz, con los puertos 3000 y 3001 libres, ejecutá

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abrí [el menú](http://localhost:3000) y [el estado de la API](http://localhost:3001/health). Ambos procesos recargan cambios. Ctrl+C detiene los dos. Mantené el mismo origen del frontend para acceder a tus ajustes guardados.

| Comando desde la raíz | Acción |
| --- | --- |
| pnpm --filter ./frontend dev | Inicia solo Next.js |
| pnpm --filter ./backend dev | Inicia solo NestJS |
| pnpm test | Ejecuta las pruebas de ambos proyectos, incluida la prueba HTTP |
| pnpm lint | Ejecuta ESLint |
| pnpm typecheck | Verifica TypeScript |
| pnpm build | Compila ambas aplicaciones |
| pnpm start | Arranca ambas aplicaciones ya compiladas |

## Configuración

Los valores predeterminados permiten arrancar sin archivos de entorno. Para cambiarlos copiá los ejemplos de cada carpeta. Evitá definir PORT globalmente porque ambos procesos lo heredan.

| Archivo | Variable | Valor local |
| --- | --- | --- |
| backend/.env | PORT | 3001 |
| backend/.env | FRONTEND_ORIGIN | http://localhost:3000 |
| frontend/.env.local | NEXT_PUBLIC_API_URL | http://localhost:3001 |

FRONTEND_ORIGIN es el origen permitido por CORS, sin barra final. NEXT_PUBLIC_API_URL indica la URL de la API y es pública. Nunca guardes secretos en variables NEXT_PUBLIC_. Para usar otro puerto web ejecutá `pnpm --filter ./frontend dev --port 3100` y actualizá FRONTEND_ORIGIN antes de iniciar la API por separado.

## Organización

pnpm workspaces administra frontend/ y backend/ con un único pnpm-lock.yaml. Para agregar una dependencia usá `pnpm --filter ./backend add nombre` o `pnpm --filter ./frontend add nombre`.

- **frontend/** contiene las rutas /, /characters/new?edit=id y /chat/[characterId], los recursos locales en public/assets/ y las pruebas. Ejecutá las herramientas visuales opcionales desde esa carpeta.
- **backend/** contiene la API. [Arquitectura y despliegue](docs/development/backend.md).
- **docs/** conserva [las referencias](docs/references/), [la procedencia de los recursos](docs/development/main-menu-assets.md) y [la guía del prototipo](docs/development/puppet-prototype-delivery.md). Las rutas de código de las guías de frontend anteriores son relativas a frontend/.
