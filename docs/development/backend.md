# Fase 2 · API de Historical Bar

[Arranque, comandos y entorno](../../README.md)

Según ADR-002, ADR-003, ADR-006 y ADR-007, Next.js mantiene la interfaz y NestJS será responsable de la lógica de aplicación. Un futuro servicio RAG se mantendrá separado con acceso por HTTP.

## Primer módulo

backend/src/main.ts inicia Nest con Express, configura CORS y abre el puerto. AppModule importa ConfigModule, HealthModule, CharactersModule y ChatModule. Cada funcionalidad tendrá su propia carpeta y controlador. Agregá servicios cuando haya lógica que separar.

GET /health devuelve HTTP 200 con JSON `{"status":"ok"}`. Comprueba que la API responde sin consultar servicios externos. No hay base de datos, autenticación, proveedores de IA ni carga de archivos en esta etapa.

## Personajes y simulación

`GET /characters` lista id, name y greeting. `GET /characters/:id` expone esos mismos campos para un personaje. El servidor conserva los prompts.

`POST /chat` acepta JSON como `{"characterId":"messi","message":"Hola","history":[]}` y devuelve HTTP 200 con characterId, reply y mode igual a `mock` o `gemini`. El historial opcional incluye hasta diez entradas previas con role (user o assistant) y content. Cada texto admite hasta 1000 caracteres. No repitas el mensaje nuevo en el historial. Los campos extra o inválidos producen 400 y un ID desconocido produce 404. El mock rota las respuestas según la última intervención del personaje sin almacenar mensajes.

### Probar Gemini localmente

Copiá `backend/.env.example` a `backend/.env` si todavía no existe. Completá `GEMINI_API_KEY` solo allí y reiniciá con `pnpm --filter ./backend dev`. Con clave el servidor escucha únicamente en 127.0.0.1. Sin ella responde en modo mock. No configures la clave en despliegues públicos.

En otra terminal PowerShell ejecutá una solicitud de prueba (consume un intento si hay clave).

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3001/chat -ContentType 'application/json' -Body '{"characterId":"messi","message":"Hola","history":[]}'
```

Repetí con `san-martin`. Revisá el modo y las métricas en la consola del servidor. El [presupuesto local](gemini-local.md) se reinicia al terminar el proceso. Un error de Google nunca activa el mock.

## Despliegue posible

Para evaluar Vercel, creá dos proyectos del mismo repositorio con directorios raíz frontend y backend. Permití incluir los archivos del workspace fuera de esos directorios. Configurá FRONTEND_ORIGIN con el origen HTTPS del sitio y reservá NEXT_PUBLIC_API_URL para la URL pública de la API. Dejá que la plataforma gestione el puerto.

La [guía de NestJS en Vercel](https://vercel.com/docs/frameworks/backend/nestjs) documenta la detección de src/main.ts con bootstrap y app.listen. Conservamos ese arranque estándar sin estado entre solicitudes. Antes de elegir proveedor, verificá /health en una vista previa y medí los arranques en frío. También se puede ejecutar como proceso Node con pnpm --filter ./backend build y pnpm --filter ./backend start desde la raíz.
