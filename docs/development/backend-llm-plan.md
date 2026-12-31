# Fase 2 — Backend e integración con Gemini

**Actualizado el 2026-12-31.** NestJS expone salud, catálogo y chat con mock o Gemini local. El paso 3 queda pendiente de validación con clave real. Se eligieron **Google Gemini Developer API** y **`gemini-3.5-flash-lite`** para generación local. Ver el [plan de integración y pruebas](gemini-local.md). Conservar la estética, rutas, escena y renderer del frontend V1. Este documento prevalece sobre el alcance histórico de A1.

## Objetivo y alcance

El objetivo de esta fase es una conversación funcional con un LLM sin RAG, como base medible para comparar después con retrieval documental. El objetivo final de Secluded Bar (repositorio `historical-bar`) es una demo pública de portfolio en la que un reclutador pueda conversar con IA real y RAG funcional, sin registrarse.

- Next.js existente + backend NestJS en TypeScript. Mantener separación frontend/backend; no trasladar la lógica Gemini a Next.js ni exponer credenciales al navegador.
- Acceso anónimo: sin registro, login, JWT, contraseña compartida, tabla User ni usuario general ficticio. Las conversaciones son independientes por navegador/personaje; el presupuesto de IA será global.
- Exactamente dos personajes precargados para el primer flujo conectado: **José de San Martín** y **Lionel Messi**. Se seleccionan y se abre su conversación directamente, sin necesidad de crear previamente un personaje.
- Gemini mediante la API de Google desde el servidor. Sin RAG, embeddings, documentos/PDF, citas documentales ni nuevo TTS en esta fase. No simular que se consultaron fuentes.
- Conservar el creador/editor y los personajes locales existentes sin borrar ni migrar sus datos; la creación/edición de personajes con IA real, prompts configurables por visitantes y carga/ingesta de fuentes quedan fuera del flujo de esta fase. No presentar esas capacidades como disponibles para Gemini.
- Sin base de datos en esta fase: catálogo y prompts estáticos, historial local, control inicial de uso local. La arquitectura de persistencia futura está decidida; implementarla en la fase de RAG/antes de habilitar IA pública.

## Personajes, prompts y contexto

Mantener un catálogo estático en el backend con identificadores estables (por ejemplo, `san-martin` y `messi`), nombre público y saludo/respuestas de demo. El contrato con el frontend debe asociar estos IDs a las representaciones visuales correspondientes. Revisar los assets y el rig reales antes de integrar; no inventar que dichas representaciones ya existen.

Mantener dos archivos de prompt individuales en el servidor (nombres orientativos: `san-martin.prompt.ts`, `messi.prompt.ts`) y un bloque global reutilizable:
- Global: conversación ficticia en un bar, tono natural y conciso, primera persona en el marco del personaje, idioma del interlocutor.
- Individual: identidad, personalidad y estilo conversacional. No incluir biografías extensas ni reproducir una base de conocimientos en el prompt; usar inicialmente el conocimiento general de Gemini. No atribuir citas, recuerdos privados ni hechos inventados a personas reales; reconocer incertidumbre. Señalar en la experiencia que se trata de una simulación, no de la persona real.
- Mantener la personalidad separada de los datos recuperados. Con RAG, los prompts estáticos pueden seguir siendo fuente de las instrucciones de rol, mientras que la evidencia factual provendrá de las fuentes recuperadas, sin necesidad de mover los prompts a PostgreSQL.

El backend resuelve el personaje y construye instrucciones de sistema; el cliente sólo aporta el ID y mensajes (no system prompts, modelo, credenciales ni límites). Validar roles, dimensiones y estructura; tratar historial y futuro contexto documental como datos no confiables.

## Modos temporales y seguridad

Mismo contrato de chat y capa de orquestación para ambos modos (adaptadores Gemini y mock simples, nombres no vinculantes):

| Configuración | Comportamiento |
| --- | --- |
| Entorno local con API key | Gemini real, límites de uso y métricas. |
| Sin API key | Respuestas pregrabadas por personaje a cada mensaje; aviso inequívoco de que la IA no está conectada. Cero llamadas a Google. |

La API key personal se configura exclusivamente en el entorno del backend local, nunca en Git, frontend, variables públicas, localStorage, respuestas HTTP ni logs. Documentar variables mediante ejemplo sin secretos. **No configurar la clave en Vercel ni otro despliegue público durante esta fase.** Si la clave está configurada pero Gemini falla o se agota la cuota, informar el error real y no ocultarlo con mock. La respuesta debe indicar si proviene del modo Gemini o demo. El modo mock es estrictamente transitorio para desarrollo y posibles previews públicas sin credenciales; no constituye el producto final ni sustituye una demo funcional con RAG.

Antes de habilitar IA para visitantes, cerrar y verificar el control antiabuso y presupuesto del proveedor, almacenamiento duradero compartido de cuota, límites de tamaño y concurrencia, manejo de errores/cuota y separación de secretos. Mantener el acceso anónimo como objetivo; no introducir autenticación por defecto. Una futura barrera de acceso requeriría una nueva decisión. Distinguir proteger el secreto de impedir consumo indirecto por terceros.

## Conversaciones y API

- Persistir mensajes de cada personaje por separado en `localStorage`, con ID estable y roles usuario/asistente. Recargar, salir o volver otro día conserva el chat en el mismo navegador/origen; ofrecer reinicio explícito. No sincronizar dispositivos ni almacenar historial en servidor/DB. Manejar almacenamiento indisponible/corrupto sin bloquear el chat. No guardar claves ni imágenes/rigs en localStorage; los datos de creación existentes siguen en IndexedDB.
- Enviar al backend el historial reciente acotado y el nuevo mensaje; no duplicar el mensaje final. El backend valida roles permitidos, cantidad, tamaño total y límites de tokens/contexto de entrada y salida; no confiar en localStorage. Identificar el modo de las respuestas para que mock no se confunda con conversación real.
- Separar orquestación, catálogo/prompts, proveedor LLM y control de consumo con módulos NestJS pequeños, sin microservicios internos ni abstracciones innecesarias. El punto de composición de contexto será la futura extensión para retrieval.
- Contrato orientativo, sujeto a revisión del código: `GET /characters` (catálogo público), `GET /characters/:id` (detalle público si necesario), `POST /chat` (ID, historial y mensaje → respuesta, modo), `GET /usage/status` (disponibilidad sin secretos), `GET /health`. Mantener misma experiencia de sala y estados de carga/error. No endpoints de usuarios, sesiones persistentes, creación remota o documentos en esta fase.

## Presupuesto global de IA

Controlar en el servidor un presupuesto diario global para todos los visitantes, no sólo por navegador. Contabilizar intentos enviados al proveedor y medir tokens de entrada, salida y totales (incluido razonamiento si se reporta), latencia y estado cuando estén disponibles. Limitar tamaño del input/historial y salida, frecuencia/concurrencia; reservar capacidad antes de invocar Gemini para evitar exceder cuota por solicitudes paralelas. No almacenar texto de chats ni claves en métricas.

Los números propuestos anteriormente (por ejemplo, 100 requests/día, 5/minuto por IP, 10 mensajes de historial, 512 tokens de salida) son referencias de prueba, no valores aprobados ni cuotas oficiales. Determinar modelo Gemini, límites y presupuesto de tokens mediante pruebas locales y documentación vigente antes de fijarlos. En esta fase sin DB, usar contador/métricas locales de proceso si resulta suficiente; un reinicio los puede perder, no sirven como protección de una demo pública multi-instancia. Para producción, exigir enforcement global duradero y atómico, incluidas solicitudes concurrentes, fallos/reintentos y límites upstream; no delegarlo al cliente.

## Fase siguiente — arquitectura RAG y persistencia (decisión cerrada)

- **PostgreSQL** como base relacional; **Prisma** como ORM del backend NestJS; **pgvector** para embeddings y búsqueda vectorial dentro de PostgreSQL, sin segunda tecnología de almacenamiento vectorial. No instalar ni crear migraciones ahora. Elegir versión, proveedor, esquema definitivo, dimensiones, índices y acceso vectorial al implementar; puede hacer falta SQL específico para pgvector.
- Primera versión de RAG: mantener San Martín y Messi precargados y cargar/indexar fuentes curadas por nosotros, separadas por personaje/colección. Sin subida pública ni creación dinámica con IA por ahora.
- Entidades conceptuales (no esquema definitivo): Character (ID/relación con catálogo), Document (fuente y metadatos, personaje/colección), DocumentChunk (texto, localizador/cita, embedding), LLMUsage y presupuesto diario (medición/reserva global). No tablas de usuarios, sesiones o chats. Mantener prompts en código; no duplicar biografía en prompts y chunks.
- Flujo: ingesta de fuentes → extracción y chunking → embeddings → PostgreSQL/pgvector → recuperación filtrada por personaje → evidencia y metadatos de cita → composición de contexto con prompt e historial → Gemini → respuesta con fuentes reales. No fabricar citas si no se recupera evidencia.
- Preservar la decisión previa de construir un servicio RAG reutilizable (Python/API HTTP, ver [visión](../project/vision.md)); NestJS orquesta la conversación y consume retrieval. PostgreSQL/pgvector es el destino de almacenamiento acordado, sin imponer que el servicio Python use Prisma ni que ambos procesos compartan esquema o credenciales. Definir propiedad de tablas, contrato HTTP y despliegue al diseñar RAG. No implementar un segundo pipeline paralelo en NestJS por anticipado.
- La demo pública final debe tener **Gemini + RAG real**, fuentes precargadas y cuota global persistente. La publicación de una preview mock no satisface este hito.

## Plan de ejecución (para cuando se autorice implementar)

1. Inspeccionar contrato/rutas/modelos existentes y definir catálogo/presets, prompts y contrato HTTP.
2. Inicializar NestJS y configuración exclusivamente local, validar entradas y crear adaptador mock para pruebas sin secretos.
3. Integrar Gemini con límites iniciales y métricas de modo local; experimentar con modelo y consumo real, errores y tiempos de respuesta.
4. Conectar selección y sala existente al backend sin rediseñar; persistir conversación por personaje y comprobar el modo sin clave.
5. Verificar ambos modos, aislamiento de chats, validación/límites, errores, seguridad del secreto, casos de cuota y regresiones del frontend.
6. Diseñar PostgreSQL/Prisma/pgvector, servicio RAG y fuentes curadas; implementar en fase separada. Resolver protección de la demo antes de activar Gemini públicamente.

**Pendiente de validar con pruebas** el SDK, los límites operativos y la latencia con respuesta completa. Quedan para más adelante el streaming, el catálogo visual definitivo, el hosting, el presupuesto persistente y el contrato RAG. Las [opciones de embeddings, costos y publicación](gemini-local.md#evaluaciones-futuras) son referencias para esas decisiones.
