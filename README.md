# Historical Bar

La fase 2 incorpora una API NestJS al prototipo de Next.js. Los personajes y retratos siguen en IndexedDB y el chat sigue siendo simulado. La interfaz todavía no consume la API.

## Arranque local

Usá Node.js 24 y npm 10 o superior. Desde la raíz, con los puertos 3000 y 3001 libres, ejecutá

```sh
npm ci
npm run dev
```

Abrí [el menú](http://localhost:3000) y [el estado de la API](http://localhost:3001/health). Ambos procesos recargan cambios. Ctrl+C detiene los dos. Mantené el mismo origen del frontend para acceder a tus personajes guardados.

| Comando desde la raíz | Acción |
| --- | --- |
| npm run dev -w frontend | Inicia solo Next.js |
| npm run dev -w backend | Inicia solo NestJS |
| npm test | Ejecuta las pruebas de ambos proyectos, incluida la prueba HTTP |
| npm run lint | Ejecuta ESLint |
| npm run typecheck | Verifica TypeScript |
| npm run build | Compila ambas aplicaciones |
| npm start | Arranca ambas aplicaciones ya compiladas |

## Configuración

Los valores predeterminados permiten arrancar sin archivos de entorno. Para cambiarlos copiá los ejemplos de cada carpeta. Evitá definir PORT globalmente porque ambos procesos lo heredan.

| Archivo | Variable | Valor local |
| --- | --- | --- |
| backend/.env | PORT | 3001 |
| backend/.env | FRONTEND_ORIGIN | http://localhost:3000 |
| frontend/.env.local | NEXT_PUBLIC_API_URL | http://localhost:3001 |

FRONTEND_ORIGIN es el origen permitido por CORS, sin barra final. NEXT_PUBLIC_API_URL queda reservada para la futura integración y es pública. Nunca guardes secretos en variables NEXT_PUBLIC_. Para usar otro puerto web ejecutá `npm run dev -w frontend -- --port 3100` y actualizá FRONTEND_ORIGIN antes de iniciar la API por separado.

## Organización

npm workspaces administra frontend/ y backend/ con un único package-lock.json. Para agregar una dependencia usá `npm install nombre -w backend` o `-w frontend`.

- **frontend/** contiene las rutas /, /characters/new, /characters/new?edit=id y /chat/[characterId], los recursos locales en public/assets/ y las pruebas. Ejecutá las herramientas visuales opcionales desde esa carpeta.
- **backend/** contiene la API. [Arquitectura y despliegue](docs/development/backend.md).
- **docs/** conserva [las referencias](docs/references/), [la procedencia de los recursos](docs/development/main-menu-assets.md) y [la guía del prototipo](docs/development/puppet-prototype-delivery.md). Las rutas de código de las guías de frontend anteriores son relativas a frontend/.
